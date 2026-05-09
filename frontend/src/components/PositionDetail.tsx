import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Container, Spinner, Alert } from 'react-bootstrap';
import { ArrowLeft } from 'react-bootstrap-icons';
import { getInterviewFlow, getCandidates, updateCandidateStage } from '../services/positionService';

interface InterviewStep {
  id: number;
  name: string;
  orderIndex: number;
  interviewFlowId: number;
  interviewTypeId: number;
}

interface Candidate {
  id: number;
  applicationId: number;
  fullName: string;
  currentInterviewStep: string;
  averageScore: number | null;
}

interface Column {
  step: InterviewStep;
  candidates: Candidate[];
}

const PositionDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [positionName, setPositionName] = useState('');
  const [columns, setColumns] = useState<Column[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stageError, setStageError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [flowData, candidatesData] = await Promise.all([
          getInterviewFlow(id),
          getCandidates(id),
        ]);

        const flow = flowData.interviewFlow;
        setPositionName(flow.positionName);

        const steps: InterviewStep[] = [...flow.interviewFlow.interviewSteps].sort(
          (a: InterviewStep, b: InterviewStep) => a.orderIndex - b.orderIndex
        );

        const cols: Column[] = steps.map((step) => ({
          step,
          candidates: candidatesData.filter(
            (c: Candidate) => c.currentInterviewStep === step.name
          ),
        }));

        setColumns(cols);
      } catch {
        setError('No se pudo cargar la posición');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  const onDragEnd = async (result: DropResult) => {
    const { source, destination } = result;

    if (!destination) return;
    if (
      source.droppableId === destination.droppableId &&
      source.index === destination.index
    )
      return;

    const sourceColIndex = columns.findIndex((c) => String(c.step.id) === source.droppableId);
    const destColIndex = columns.findIndex((c) => String(c.step.id) === destination.droppableId);

    if (sourceColIndex === -1 || destColIndex === -1) return;

    const previousColumns = columns;

    const newColumns = columns.map((col) => ({ ...col, candidates: [...col.candidates] }));
    const [movedCandidate] = newColumns[sourceColIndex].candidates.splice(source.index, 1);
    const updatedCandidate = {
      ...movedCandidate,
      currentInterviewStep: newColumns[destColIndex].step.name,
    };
    newColumns[destColIndex].candidates.splice(destination.index, 0, updatedCandidate);

    setColumns(newColumns);
    setStageError(null);

    try {
      await updateCandidateStage(
        movedCandidate.id,
        movedCandidate.applicationId,
        newColumns[destColIndex].step.id
      );
    } catch {
      setColumns(previousColumns);
      setStageError('No se pudo actualizar la fase del candidato. Intentá de nuevo.');
    }
  };

  if (loading) {
    return (
      <Container className="mt-5 text-center">
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Cargando...</span>
        </Spinner>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="mt-5">
        <button
          className="btn btn-link p-0 mb-3 text-dark d-flex align-items-center gap-1"
          onClick={() => navigate('/positions')}
        >
          <ArrowLeft size={20} /> Volver a posiciones
        </button>
        <Alert variant="danger">{error}</Alert>
      </Container>
    );
  }

  return (
    <Container fluid className="mt-4 px-4">
      <div className="d-flex align-items-center mb-4">
        <button
          className="btn btn-link p-0 me-3 text-dark"
          onClick={() => navigate('/positions')}
          aria-label="Volver al listado"
        >
          <ArrowLeft size={24} />
        </button>
        <h2 className="mb-0">{positionName}</h2>
      </div>

      {stageError && (
        <Alert variant="danger" dismissible onClose={() => setStageError(null)}>
          {stageError}
        </Alert>
      )}

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="d-flex gap-3 overflow-auto pb-3 flex-column flex-md-row">
          {columns.map((col) => (
            <div key={col.step.id} style={{ minWidth: '260px', flex: '1' }}>
              <div className="bg-light rounded p-2 mb-2">
                <h6 className="text-center fw-bold mb-0">{col.step.name}</h6>
              </div>
              <Droppable droppableId={String(col.step.id)}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    data-testid={`column-${col.step.id}`}
                    style={{
                      minHeight: '200px',
                      backgroundColor: snapshot.isDraggingOver ? '#e8f4fd' : '#f8f9fa',
                      borderRadius: '8px',
                      padding: '8px',
                      transition: 'background-color 0.2s',
                    }}
                  >
                    {col.candidates.map((candidate, index) => (
                      <Draggable
                        key={String(candidate.applicationId)}
                        draggableId={String(candidate.applicationId)}
                        index={index}
                      >
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className="card mb-2 shadow-sm"
                            data-testid={`candidate-${candidate.applicationId}`}
                            style={{
                              ...provided.draggableProps.style,
                              opacity: snapshot.isDragging ? 0.8 : 1,
                            }}
                          >
                            <div className="card-body p-2">
                              <p className="fw-semibold mb-1 small">{candidate.fullName}</p>
                              <p className="text-muted mb-0 small">
                                {candidate.averageScore != null && candidate.averageScore > 0
                                  ? `★ ${candidate.averageScore}`
                                  : 'Sin puntuación'}
                              </p>
                            </div>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          ))}
        </div>
      </DragDropContext>
    </Container>
  );
};

export default PositionDetail;
