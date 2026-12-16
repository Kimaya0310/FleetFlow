import React from 'react';
import { motion } from 'framer-motion';
import { useMap } from '../hooks/useMap';
import { LiveOperationsMap } from '../components/map/LiveOperationsMap';
import { pageTransition } from '../animations/motionVariants';

export default function LiveMapPage() {
  const { riders, selectedRiderId, setSelectedRiderId } = useMap();

  return (
    <motion.div {...pageTransition} className="space-y-4">
      <LiveOperationsMap
        riders={riders}
        selectedRiderId={selectedRiderId}
        onSelectRider={setSelectedRiderId}
        showWarehouses
        showSidebar
        heightClass="h-[calc(100vh-128px)] min-h-[540px]"
      />
    </motion.div>
  );
}
