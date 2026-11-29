from fastapi import APIRouter, HTTPException
from app.repositories.dataset_repository import DatasetRepository
from app.services.ml.model_service import model

router = APIRouter(
    prefix="/prediction",
    tags=["Prediction Details"],
)


@router.get("/{message_id}")
def get_prediction(message_id: str):

    repo = DatasetRepository()
    row = repo.messages[repo.messages["message_id"] == message_id]

    if row.empty:
        raise HTTPException(
            status_code=404,
            detail="Prediction not found",
        )

    return model.predict(row)[0]
