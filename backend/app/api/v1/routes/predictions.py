from fastapi import APIRouter
from app.repositories.dataset_repository import DatasetRepository
from app.services.ml.model_service import model

router = APIRouter(
    prefix="/predictions",
    tags=["Predictions"],
)


repo = DatasetRepository()


@router.get("/")
def get_predictions():
    return model.predict(repo.messages)
