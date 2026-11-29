from pathlib import Path

import pandas as pd

from app.services.ml.model_service import model


messages = pd.read_csv(model.dataset_path / "messages.csv")
predictions = model.predict(messages)
project_root = Path(__file__).resolve().parents[1]
output_path = project_root / "output.csv"
output_columns = [
    "message_id",
    "action",
    "message_type",
    "reason",
    "confidence",
    "evidence_message_ids",
]
pd.DataFrame(predictions)[output_columns].to_csv(output_path, index=False)
print(f"Trained on {model.training_rows} labeled examples; wrote {len(predictions)} predictions to {output_path}.")
