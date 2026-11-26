import React from 'react';
import { AngleUnit, MemoryRegisters } from '../../types/calculator';
import { FunctionGrapherCanvas } from '../FunctionGrapherCanvas';

interface GraphPlotterPanelProps {
  angleUnit: AngleUnit;
  registers: MemoryRegisters;
}

export const GraphPlotterPanel: React.FC<GraphPlotterPanelProps> = ({ angleUnit, registers }) => {
  return (
    <FunctionGrapherCanvas
      initialFx="x^3 - 3*x"
      initialGx="sin(x)"
      angleUnit={angleUnit}
      registers={registers}
    />
  );
};
