export type BooleanOperationType = 'union' | 'subtract' | 'intersect' | 'xor';

export type OperationRecord = {
  id: string;
  type: 'create-rect' | 'create-pen' | 'create-text' | BooleanOperationType;
  inputIds: string[];
  outputId: string;
  timestamp: number;
};
