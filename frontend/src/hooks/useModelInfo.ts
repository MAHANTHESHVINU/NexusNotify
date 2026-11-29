import { useEffect, useState } from "react";
import { api } from "../api/api";

export type ModelInfo = {
  status: string;
  algorithm: string;
  training_rows: number;
  training_source: string;
  predicted_messages: number;
  actions: string[];
  message_types: string[];
};

export function useModelInfo() {
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  useEffect(() => {
    api.get<ModelInfo>("/model/status").then(({ data }) => setModelInfo(data)).catch(() => setModelInfo(null));
  }, []);
  return modelInfo;
}
