from fastapi import APIRouter

from app.repositories.dataset_repository import DatasetRepository
from app.services.ml.model_service import model

router = APIRouter(prefix="/model", tags=["Model"])


@router.get("/status")
def get_model_status():
    status = model.status()
    status["predicted_messages"] = len(DatasetRepository().messages)
    return status
