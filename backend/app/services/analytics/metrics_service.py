from app.repositories.dataset_repository import DatasetRepository
from app.services.ml.model_service import model


class MetricsService:
    def get_metrics(self):
        return {
            "accuracy": None,
            "precision": None,
            "recall": None,
            "f1_score": None,
            "confusion_matrix": [],
            "metrics_available": False,
            "note": "The main messages have no ground-truth labels, so evaluation scores are not available.",
            "training_rows": model.training_rows,
            "predicted_messages": len(DatasetRepository().messages),
        }
