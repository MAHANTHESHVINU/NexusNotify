from pathlib import Path
import os

import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

class NotificationModel:
    """Small supervised text model fitted from the challenge's labeled examples."""

    def __init__(self):
        dataset_path = Path(os.getenv("DATASET_PATH", "../datasets"))
        if not dataset_path.is_absolute():
            dataset_path = Path(__file__).resolve().parents[3] / dataset_path
        self.dataset_path = dataset_path
        labeled_path = dataset_path / "sample_messages.csv"
        if not labeled_path.exists():
            raise FileNotFoundError(f"Labeled training data not found: {labeled_path}")

        training = pd.read_csv(labeled_path).fillna("")
        required = {"message_text", "conversation_type", "forwarded_count", "action", "message_type"}
        missing = required.difference(training.columns)
        if missing:
            raise ValueError(f"Training data is missing columns: {', '.join(sorted(missing))}")
        training = training[
            training["action"].astype(str).str.strip().ne("")
            & training["message_type"].astype(str).str.strip().ne("")
        ].copy()
        training["forwarded_count"] = pd.to_numeric(training["forwarded_count"], errors="coerce").fillna(0)
        training["message_text"] = training["message_text"].astype(str)
        training["conversation_type"] = training["conversation_type"].astype(str).str.lower()
        training["action"] = training["action"].astype(str).str.lower()
        training["message_type"] = training["message_type"].astype(str).str.lower()

        self.training_rows = len(training)
        self.action_classes = sorted(training["action"].unique().tolist())
        self.type_classes = sorted(training["message_type"].unique().tolist())
        self.action_model = self._build_model()
        self.type_model = self._build_model()
        features = training[["message_text", "conversation_type", "forwarded_count"]]
        self.action_model.fit(features, training["action"])
        self.type_model.fit(features, training["message_type"])

    @staticmethod
    def _build_model() -> Pipeline:
        features = ColumnTransformer(
            transformers=[
                (
                    "text",
                    TfidfVectorizer(
                        lowercase=True,
                        stop_words="english",
                        ngram_range=(1, 2),
                        sublinear_tf=True,
                        max_features=5000,
                    ),
                    "message_text",
                ),
                ("context", OneHotEncoder(handle_unknown="ignore"), ["conversation_type"]),
                ("forwarded", StandardScaler(), ["forwarded_count"]),
            ]
        )
        return Pipeline(
            [
                ("features", features),
                (
                    "classifier",
                    LogisticRegression(
                        max_iter=2000,
                        class_weight="balanced",
                        C=2.0,
                        random_state=42,
                    ),
                ),
            ]
        )

    def status(self) -> dict:
        return {
            "status": "trained",
            "algorithm": "TF-IDF + Logistic Regression",
            "training_rows": self.training_rows,
            "training_source": "HackerRank Orchestrate dataset/sample_messages.csv",
            "predicted_messages": 0,
            "actions": self.action_classes,
            "message_types": self.type_classes,
        }

    def predict(self, messages: pd.DataFrame) -> list[dict]:
        if messages.empty:
            return []
        rows = messages.copy().fillna("")
        rows["message_text"] = rows.get("message_text", "").astype(str)
        rows["conversation_type"] = rows.get("conversation_type", "unknown").astype(str).str.lower()
        rows["forwarded_count"] = pd.to_numeric(rows.get("forwarded_count", 0), errors="coerce").fillna(0)
        features = rows[["message_text", "conversation_type", "forwarded_count"]]
        action_probabilities = self.action_model.predict_proba(features)
        type_probabilities = self.type_model.predict_proba(features)
        action_classes = self.action_model.named_steps["classifier"].classes_
        type_classes = self.type_model.named_steps["classifier"].classes_
        action_indices = action_probabilities.argmax(axis=1)
        type_indices = type_probabilities.argmax(axis=1)

        predictions = []
        for index, (_, row) in enumerate(rows.iterrows()):
            action = str(action_classes[action_indices[index]])
            message_type = str(type_classes[type_indices[index]])
            confidence = float(min(action_probabilities[index, action_indices[index]], type_probabilities[index, type_indices[index]]))
            predictions.append(
                {
                    "message_id": str(row.get("message_id", "")),
                    "action": action,
                    "message_type": message_type,
                    "reason": f"The trained classifier reads this as {message_type.replace('_', ' ')} content and suggests {action.replace('_', ' ')}.",
                    "confidence": round(confidence, 4),
                    "evidence_message_ids": "",
                    "message_text": str(row.get("message_text", "")),
                    "conversation_type": str(row.get("conversation_type", "unknown")),
                    "created_at": str(row.get("created_at", "")),
                }
            )
        return predictions


model = NotificationModel()
