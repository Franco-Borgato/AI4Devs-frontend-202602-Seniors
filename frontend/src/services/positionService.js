const API_BASE = 'http://localhost:3010';

export const getInterviewFlow = async (positionId) => {
  const response = await fetch(`${API_BASE}/position/${positionId}/interviewflow`);
  if (!response.ok) throw new Error('Error al cargar la posición');
  return response.json();
};

export const getCandidates = async (positionId) => {
  const response = await fetch(`${API_BASE}/position/${positionId}/candidates`);
  if (!response.ok) throw new Error('Error al cargar los candidatos');
  return response.json();
};

export const updateCandidateStage = async (candidateId, applicationId, interviewStepId) => {
  const response = await fetch(`${API_BASE}/candidates/${candidateId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicationId: String(applicationId),
      currentInterviewStep: String(interviewStepId),
    }),
  });
  if (!response.ok) throw new Error('Error al actualizar la fase del candidato');
  return response.json();
};
