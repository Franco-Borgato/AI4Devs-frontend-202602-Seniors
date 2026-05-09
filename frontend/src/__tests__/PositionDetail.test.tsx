import React from 'react';
import { render, screen, waitFor, act, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PositionDetail from '../components/PositionDetail';

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({ id: '1' }),
  useNavigate: () => mockNavigate,
}));

jest.mock('react-bootstrap-icons', () => ({
  ArrowLeft: ({ size }: { size?: number }) => <span data-testid="arrow-left">←</span>,
}));

// Capture onDragEnd via global so it's accessible after component renders
jest.mock('@hello-pangea/dnd', () => {
  const React = require('react');
  return {
    DragDropContext: ({ children, onDragEnd }: any) => {
      (global as any).__capturedOnDragEnd = onDragEnd;
      return React.createElement(React.Fragment, null, children);
    },
    Droppable: ({ children, droppableId }: any) =>
      children(
        { innerRef: () => {}, droppableProps: { 'data-droppable-id': droppableId }, placeholder: null },
        { isDraggingOver: false }
      ),
    Draggable: ({ children }: any) =>
      children(
        { innerRef: () => {}, draggableProps: { style: {} }, dragHandleProps: {} },
        { isDragging: false }
      ),
  };
});

// ── Fixtures ─────────────────────────────────────────────────────────────────

// Estructura real del backend: { interviewFlow: { positionName, interviewFlow: { interviewSteps } } }
const mockFlow = {
  interviewFlow: {
    positionName: 'Senior Backend Engineer',
    interviewFlow: {
      id: 1,
      description: 'Standard process',
      interviewSteps: [
        { id: 1, interviewFlowId: 1, interviewTypeId: 1, name: 'Initial Screening', orderIndex: 1 },
        { id: 2, interviewFlowId: 1, interviewTypeId: 2, name: 'Technical Interview', orderIndex: 2 },
        { id: 3, interviewFlowId: 1, interviewTypeId: 3, name: 'Manager Interview', orderIndex: 3 },
      ],
    },
  },
};

const mockCandidates = [
  { id: 1, applicationId: 101, fullName: 'Jane Smith', currentInterviewStep: 'Technical Interview', averageScore: 4 },
  { id: 2, applicationId: 102, fullName: 'Carlos García', currentInterviewStep: 'Initial Screening', averageScore: 0 },
  { id: 3, applicationId: 103, fullName: 'John Doe', currentInterviewStep: 'Manager Interview', averageScore: 5 },
];

const mockFetchSuccess = () => {
  global.fetch = jest.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => mockFlow })
    .mockResolvedValueOnce({ ok: true, json: async () => mockCandidates });
};

// ── T-01: Navegación ─────────────────────────────────────────────────────────

describe('T-01 — Navegación a detalle de posición', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    (global as any).__capturedOnDragEnd = null;
  });

  afterEach(() => jest.clearAllMocks());

  test('muestra spinner mientras carga los datos', () => {
    global.fetch = jest.fn(() => new Promise(() => {}));
    render(<PositionDetail />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  test('muestra el título de la posición tras cargar', async () => {
    mockFetchSuccess();
    render(<PositionDetail />);
    await waitFor(() =>
      expect(screen.getByText('Senior Backend Engineer')).toBeInTheDocument()
    );
  });

  test('botón de retorno navega a /positions', async () => {
    mockFetchSuccess();
    render(<PositionDetail />);
    await waitFor(() => screen.getByText('Senior Backend Engineer'));

    await userEvent.click(screen.getByRole('button', { name: /volver al listado/i }));
    expect(mockNavigate).toHaveBeenCalledWith('/positions');
  });

  test('muestra error y botón "Volver a posiciones" cuando falla la API', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({ ok: false });
    render(<PositionDetail />);

    await waitFor(() =>
      expect(screen.getByText(/no se pudo cargar la posición/i)).toBeInTheDocument()
    );
    expect(screen.getByText(/volver a posiciones/i)).toBeInTheDocument();
  });

  test('botón de retorno en estado de error también navega a /positions', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({ ok: false });
    render(<PositionDetail />);
    await waitFor(() => screen.getByText(/volver a posiciones/i));

    await userEvent.click(screen.getByText(/volver a posiciones/i));
    expect(mockNavigate).toHaveBeenCalledWith('/positions');
  });
});

// ── T-02: Renderizado del Kanban ──────────────────────────────────────────────

describe('T-02 — Renderizado del tablero Kanban', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    (global as any).__capturedOnDragEnd = null;
  });

  afterEach(() => jest.clearAllMocks());

  test('renderiza una columna por cada fase del proceso', async () => {
    mockFetchSuccess();
    render(<PositionDetail />);

    await waitFor(() => {
      expect(screen.getByText('Initial Screening')).toBeInTheDocument();
      expect(screen.getByText('Technical Interview')).toBeInTheDocument();
      expect(screen.getByText('Manager Interview')).toBeInTheDocument();
    });
  });

  test('ubica a cada candidato en su columna correcta', async () => {
    mockFetchSuccess();
    render(<PositionDetail />);
    await waitFor(() => screen.getByText('Jane Smith'));

    const col1 = screen.getByTestId('column-1');
    const col2 = screen.getByTestId('column-2');
    const col3 = screen.getByTestId('column-3');

    expect(within(col1).getByText('Carlos García')).toBeInTheDocument();
    expect(within(col2).getByText('Jane Smith')).toBeInTheDocument();
    expect(within(col3).getByText('John Doe')).toBeInTheDocument();
  });

  test('muestra la puntuación media de cada candidato', async () => {
    mockFetchSuccess();
    render(<PositionDetail />);
    await waitFor(() => screen.getByText('Jane Smith'));

    expect(screen.getByText('★ 4')).toBeInTheDocument();
    expect(screen.getByText('★ 5')).toBeInTheDocument();
  });

  test('muestra "Sin puntuación" cuando el score es 0', async () => {
    mockFetchSuccess();
    render(<PositionDetail />);
    await waitFor(() => screen.getByText('Carlos García'));

    expect(screen.getAllByText('Sin puntuación')).toHaveLength(1);
  });

  test('muestra error en el tablero si falla la carga', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({ ok: false });
    render(<PositionDetail />);

    await waitFor(() =>
      expect(screen.getByText(/no se pudo cargar la posición/i)).toBeInTheDocument()
    );
  });

  test('ordena las columnas por orderIndex', async () => {
    mockFetchSuccess();
    render(<PositionDetail />);
    await waitFor(() => screen.getByText('Initial Screening'));

    const headings = screen.getAllByRole('heading', { level: 6 });
    expect(headings[0]).toHaveTextContent('Initial Screening');
    expect(headings[1]).toHaveTextContent('Technical Interview');
    expect(headings[2]).toHaveTextContent('Manager Interview');
  });
});

// ── T-03: Drag & Drop ─────────────────────────────────────────────────────────

describe('T-03 — Drag & drop para actualizar fase', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    (global as any).__capturedOnDragEnd = null;
  });

  afterEach(() => jest.clearAllMocks());

  const setupWithPut = (putOk = true) => {
    global.fetch = jest.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockFlow })
      .mockResolvedValueOnce({ ok: true, json: async () => mockCandidates })
      .mockResolvedValueOnce({
        ok: putOk,
        json: async () => ({ message: 'Candidate stage updated successfully' }),
      });
  };

  test('no llama a la API si se suelta en la misma columna y posición', async () => {
    mockFetchSuccess();
    render(<PositionDetail />);
    await waitFor(() => screen.getByText('Jane Smith'));

    await act(async () => {
      (global as any).__capturedOnDragEnd({
        source: { droppableId: '2', index: 0 },
        destination: { droppableId: '2', index: 0 },
        draggableId: '101',
      });
    });

    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  test('no llama a la API si se suelta fuera de una columna', async () => {
    mockFetchSuccess();
    render(<PositionDetail />);
    await waitFor(() => screen.getByText('Jane Smith'));

    await act(async () => {
      (global as any).__capturedOnDragEnd({
        source: { droppableId: '2', index: 0 },
        destination: null,
        draggableId: '101',
      });
    });

    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  test('llama a PUT /candidates/:id con los datos correctos al mover un candidato', async () => {
    setupWithPut(true);
    render(<PositionDetail />);
    await waitFor(() => screen.getByText('Jane Smith'));

    await act(async () => {
      await (global as any).__capturedOnDragEnd({
        source: { droppableId: '2', index: 0 },
        destination: { droppableId: '1', index: 0 },
        draggableId: '101',
      });
    });

    expect(global.fetch).toHaveBeenCalledTimes(3);
    const [url, options] = (global.fetch as jest.Mock).mock.calls[2];
    expect(url).toContain('/candidates/1');
    expect(options.method).toBe('PUT');
    const body = JSON.parse(options.body);
    expect(body.applicationId).toBe('101');
    expect(body.currentInterviewStep).toBe('1');
  });

  test('mueve la tarjeta optimistamente antes de que responda la API', async () => {
    let resolvePut: () => void;
    const putPromise = new Promise<void>((resolve) => { resolvePut = resolve; });

    global.fetch = jest.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockFlow })
      .mockResolvedValueOnce({ ok: true, json: async () => mockCandidates })
      .mockReturnValueOnce(putPromise.then(() => ({ ok: true, json: async () => ({}) })));

    render(<PositionDetail />);
    await waitFor(() => screen.getByText('Jane Smith'));

    act(() => {
      (global as any).__capturedOnDragEnd({
        source: { droppableId: '2', index: 0 },
        destination: { droppableId: '1', index: 0 },
        draggableId: '101',
      });
    });

    // Jane Smith should have moved to column-1 before API resolves
    await waitFor(() => {
      const col1 = screen.getByTestId('column-1');
      expect(within(col1).getByText('Jane Smith')).toBeInTheDocument();
    });

    resolvePut!();
  });

  test('revierte la tarjeta a su columna original si la API falla', async () => {
    setupWithPut(false);
    render(<PositionDetail />);
    await waitFor(() => screen.getByText('Jane Smith'));

    // Jane Smith starts in column-2
    expect(within(screen.getByTestId('column-2')).getByText('Jane Smith')).toBeInTheDocument();

    await act(async () => {
      await (global as any).__capturedOnDragEnd({
        source: { droppableId: '2', index: 0 },
        destination: { droppableId: '1', index: 0 },
        draggableId: '101',
      });
    });

    await waitFor(() => {
      expect(screen.getByText(/no se pudo actualizar la fase/i)).toBeInTheDocument();
      // Jane Smith reverted to column-2
      expect(within(screen.getByTestId('column-2')).getByText('Jane Smith')).toBeInTheDocument();
    });
  });
});
