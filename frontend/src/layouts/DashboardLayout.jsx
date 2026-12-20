import { useState } from 'react';
import { motion } from 'framer-motion';
import Sidebar from '../components/dashboard/Sidebar';
import DashboardHeader from '../components/dashboard/DashboardHeader';
import AmbientGlow from '../components/backgrounds/AmbientGlow';
import BotanicalPattern from '../components/backgrounds/BotanicalPattern';

const ROLE_CANVAS = {
  donor: 'bg-[#FAF9F3]',
  ngo: 'bg-[#F7F5EC]',
  admin: 'bg-[#F4F6F1]',
};

export default function DashboardLayout({
  role = 'donor',
  title,
  subtitle,
  breadcrumbs = [],
  actions,
  activeAdminSection,
  onSelectAdminSection,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className={`relative flex min-h-screen ${ROLE_CANVAS[role] || 'bg-[#FAF9F3]'}`}>
      <Sidebar
        role={role}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeAdminSection={activeAdminSection}
        onSelectAdminSection={onSelectAdminSection}
      />

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Role-specific atmospheric background layer (pointer-events-none) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 fl-grain opacity-60" />
          <AmbientGlow variant="light" />
          {role === 'ngo' ? (
            <BotanicalPattern variant="nodes" tone="dark" className="opacity-55" />
          ) : role === 'donor' ? (
            <BotanicalPattern variant="leaves" tone="dark" className="opacity-60" />
          ) : (
            <BotanicalPattern variant="nodes" tone="dark" className="opacity-35" />
          )}
        </div>

        <DashboardHeader
          title={title}
          subtitle={subtitle}
          breadcrumbs={breadcrumbs}
          actions={actions}
          onMenuClick={() => setSidebarOpen(true)}
        />
        <motion.main
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
