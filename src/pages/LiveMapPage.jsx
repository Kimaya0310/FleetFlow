import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { LiveOperationsMap } from '../components/map/LiveOperationsMap';

export function LiveMapPage() {
  const { riders } = useApp();
  const [selectedRiderId, setSelectedRiderId] = useState('RDR-01');

  return (
    <div className="space-y-4 animate-fadeIn">
      <LiveOperationsMap
        riders={riders}
        selectedRiderId={selectedRiderId}
        onSelectRider={setSelectedRiderId}
        showWarehouses
        showSidebar
        heightClass="h-[calc(100vh-128px)] min-h-[540px]"
      />
    </div>
  );
}
