"""Train and serve a small, explainable notification router from local data."""

from collections import defaultdict
from pathlib import Path
import os
import re

import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.metrics.pairwise import cosine_similarity


ACTION_LABELS = {"notify", "digest", "mute"}
TYPE_LABELS = {
    "personal", "urgent", "event", "payment", "business_update",
    "promotion", "greeting", "forward", "spam", "scam", "unknown",
}
SCAM_PATTERNS = (
    r"\botp\b.{0,60}\b(delivery|release|verify|claim|refund|fee|account)\b",
    r"\b(click|open|visit)\b.{0,30}\b(link|url|website)\b.{0,70}\b(password|otp|pin|bank|account)\b",
    r"\b(account|bank|wallet)\b.{0,35}\b(blocked|suspend|expire)\b.{0,70}\b(otp|password|pin|link)\b",
    r"\b(won|winner|lottery|prize)\b.{0,70}\b(pay|fee|otp|claim)\b",
)


class NotificationModel:
    """TF-IDF classifiers with recipient behavior features and history retrieval."""

    numeric_features = ["forwarded_count", "open_rate", "reply_rate", "dismiss_rate", "report_rate"]
    categorical_features = ["conversation_type", "media_type"]

    def __init__(self):
        dataset_path = Path(os.getenv("DATASET_PATH", "../datasets"))
        if not dataset_path.is_absolute():
            dataset_path = Path(__file__).resolve().parents[3] / dataset_path
        self.dataset_path = dataset_path.resolve()
        training = pd.read_csv(self.dataset_path / "sample_messages.csv").fillna("")
        required = {"message_text", "conversation_type", "forwarded_count", "action", "message_type"}
        missing = required.difference(training.columns)
        if missing:
            raise ValueError(f"Training data is missing columns: {', '.join(sorted(missing))}")
        training = training[training.action.isin(ACTION_LABELS) & training.message_type.isin(TYPE_LABELS)].copy()
        self.training_rows = len(training)
        self.action_classes = sorted(training.action.unique().tolist())
        self.type_classes = sorted(training.message_type.unique().tolist())

        self.users = self._load_optional("users.csv")
        self.history = self._load_optional("message_history.csv")
        self.events = self._load_optional("message_events.csv")
        self.user_signals = self._build_user_signals()
        self.history = self._join_history_events()
        self._history_vectorizer = TfidfVectorizer(lowercase=True, stop_words="english", ngram_range=(1, 2), max_features=8000)
        self._history_matrix = self._history_vectorizer.fit_transform(self.history.message_text.astype(str)) if not self.history.empty else None

        training_features = self._features(training)
        self.action_model = self._build_model()
        self.type_model = self._build_model()
        self.action_model.fit(training_features, training.action)
        self.type_model.fit(training_features, training.message_type)

    def _load_optional(self, filename: str) -> pd.DataFrame:
        path = self.dataset_path / filename
        return pd.read_csv(path).fillna("") if path.exists() else pd.DataFrame()

    def _build_user_signals(self) -> dict[str, dict[str, float]]:
        stats: dict[str, dict[str, float]] = defaultdict(dict)
        if not self.events.empty:
            events = self.events.copy()
            for column in ("message_opened", "message_replied", "notification_dismissed", "message_reported"):
                events[column] = pd.to_numeric(events.get(column, 0), errors="coerce").fillna(0)
            grouped = events.groupby("user_id")
            for user_id, rows in grouped:
                total = max(len(rows), 1)
                stats[str(user_id)] = {
                    "open_rate": float(rows.message_opened.mean()),
                    "reply_rate": float(rows.message_replied.mean()),
                    "dismiss_rate": float(rows.notification_dismissed.mean()),
                    "report_rate": float(rows.message_reported.mean()),
                }
        if not self.users.empty:
            users = self.users.set_index("user_id")
            for user_id, row in users.iterrows():
                signals = stats[str(user_id)]
                opened = pd.to_numeric(row.get("messages_opened_30d", 0), errors="coerce")
                replied = pd.to_numeric(row.get("messages_replied_30d", 0), errors="coerce")
                dismissed = pd.to_numeric(row.get("notifications_dismissed_30d", 0), errors="coerce")
                reported = pd.to_numeric(row.get("messages_reported_30d", 0), errors="coerce")
                denominator = max(float(opened + dismissed + reported), 1)
                signals.setdefault("open_rate", float(opened / denominator))
                signals.setdefault("reply_rate", float(replied / max(float(opened), 1)))
                signals.setdefault("dismiss_rate", float(dismissed / denominator))
                signals.setdefault("report_rate", float(reported / denominator))
        return stats

    def _join_history_events(self) -> pd.DataFrame:
        if self.history.empty:
            return pd.DataFrame(columns=["message_id", "user_id", "message_text", "message_opened", "message_replied", "notification_dismissed", "message_reported"])
        history = self.history.copy()
        history["message_text"] = history.get("message_text", "").astype(str)
        if not self.events.empty and {"message_id", "user_id"}.issubset(self.events.columns):
            event_columns = [column for column in ("message_id", "user_id", "message_opened", "message_replied", "notification_dismissed", "message_reported") if column in self.events]
            history = history.merge(self.events[event_columns], on=["message_id", "user_id"], how="left")
        for column in ("message_opened", "message_replied", "notification_dismissed", "message_reported"):
            if column not in history:
                history[column] = 0
            history[column] = pd.to_numeric(history[column], errors="coerce").fillna(0)
        return history

    @staticmethod
    def _build_model() -> Pipeline:
        features = ColumnTransformer(transformers=[
            ("text", TfidfVectorizer(lowercase=True, stop_words="english", ngram_range=(1, 2), sublinear_tf=True, max_features=8000, min_df=1), "message_text"),
            ("context", OneHotEncoder(handle_unknown="ignore"), NotificationModel.categorical_features),
            ("behavior", StandardScaler(), NotificationModel.numeric_features),
        ])
        return Pipeline([("features", features), ("classifier", LogisticRegression(max_iter=3000, class_weight="balanced", C=1.5, random_state=42))])

    def _features(self, rows: pd.DataFrame) -> pd.DataFrame:
        features = pd.DataFrame(index=rows.index)
        features["message_text"] = rows.get("message_text", pd.Series("", index=rows.index)).astype(str)
        for column in self.categorical_features:
            features[column] = rows.get(column, pd.Series("", index=rows.index)).astype(str).str.lower().replace("", "unknown")
        features["forwarded_count"] = pd.to_numeric(rows.get("forwarded_count", pd.Series(0, index=rows.index)), errors="coerce").fillna(0).clip(0, 100)
        defaults = {"open_rate": .5, "reply_rate": .2, "dismiss_rate": .2, "report_rate": .01}
        for column, default in defaults.items():
            features[column] = rows.get("user_id", pd.Series("", index=rows.index)).astype(str).map(lambda user: self.user_signals.get(user, {}).get(column, default)).astype(float)
        return features

    def _retrieve_evidence(self, row: pd.Series, limit: int = 2) -> list[str]:
        if self._history_matrix is None:
            return []
        text = str(row.get("message_text", "")).strip()
        if not text:
            return []
        user_id = str(row.get("user_id", ""))
        vector = self._history_vectorizer.transform([text])
        similarities = cosine_similarity(vector, self._history_matrix).ravel()
        candidates = self.history.copy()
        candidates["similarity"] = similarities
        candidates = candidates[(candidates.user_id.astype(str) == user_id) & (candidates.similarity >= .08)]
        if candidates.empty:
            return []
        candidates["behavior"] = candidates.message_replied * .2 + candidates.message_opened * .05 - candidates.notification_dismissed * .08 - candidates.message_reported * .35
        candidates["score"] = candidates.similarity + candidates.behavior
        candidates = candidates.sort_values("score", ascending=False).drop_duplicates("message_id")
        return candidates.head(limit).message_id.astype(str).tolist()

    def _safety_override(self, text: str) -> bool:
        normalized = re.sub(r"\s+", " ", text.lower())
        return any(re.search(pattern, normalized) for pattern in SCAM_PATTERNS)

    def status(self) -> dict:
        return {
            "status": "trained", "algorithm": "TF-IDF + Logistic Regression + recipient behavior",
            "training_rows": self.training_rows,
            "training_source": "datasets/sample_messages.csv (30 labeled examples)",
            "context_sources": [name for name, frame in (("users", self.users), ("message_history", self.history), ("message_events", self.events)) if not frame.empty],
            "predicted_messages": 0, "actions": self.action_classes, "message_types": self.type_classes,
        }

    def predict(self, messages: pd.DataFrame) -> list[dict]:
        if messages.empty:
            return []
        rows = messages.copy().fillna("")
        features = self._features(rows)
        action_probabilities = self.action_model.predict_proba(features)
        type_probabilities = self.type_model.predict_proba(features)
        action_classes = self.action_model.named_steps["classifier"].classes_
        type_classes = self.type_model.named_steps["classifier"].classes_
        predictions = []
        for index, (_, row) in enumerate(rows.iterrows()):
            action_index = int(action_probabilities[index].argmax())
            type_index = int(type_probabilities[index].argmax())
            action = str(action_classes[action_index])
            message_type = str(type_classes[type_index])
            text = str(row.get("message_text", ""))
            safety_override = self._safety_override(text)
            if safety_override:
                action, message_type = "mute", "scam"
            confidence = min(float(action_probabilities[index, action_index]), float(type_probabilities[index, type_index]))
            if safety_override:
                confidence = max(confidence, .82)
            evidence = self._retrieve_evidence(row)
            reason = f"Classified as {message_type.replace('_', ' ')}; {action} is recommended from the message and recipient context."
            if safety_override:
                reason = "The message combines a credential or payment request with suspicious urgency or a link, so it is muted as a likely scam."
            elif evidence:
                reason += " Similar messages from this user were checked against past opens, replies, dismissals, and reports."
            predictions.append({
                "message_id": str(row.get("message_id", "")), "action": action, "message_type": message_type,
                "reason": reason, "confidence": round(max(0.0, min(1.0, confidence)), 4),
                "evidence_message_ids": ";".join(evidence) if evidence else "none",
                "message_text": text, "conversation_type": str(row.get("conversation_type", "unknown")),
                "created_at": str(row.get("created_at", "")), "media_type": str(row.get("media_type", "")),
            })
        return predictions


model = NotificationModel()
