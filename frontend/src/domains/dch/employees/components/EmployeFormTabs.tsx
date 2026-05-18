import type { EmployeFormTab } from '../types/employe-form.types';

interface EmployeFormTabsProps {
  tabs: readonly EmployeFormTab[];
  activeTab: EmployeFormTab;
  onTabChange: (tab: EmployeFormTab) => void;
}

export function EmployeFormTabs({
  tabs,
  activeTab,
  onTabChange,
}: EmployeFormTabsProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.5rem',
        marginBottom: '2rem',
        justifyContent: 'center',
      }}
    >
      {tabs.map((tab) => (
        <button
          key={tab}
          onClick={() => onTabChange(tab)}
          style={{
            padding: '0.5rem 1rem',
            background: activeTab === tab ? '#173F7A' : 'transparent',
            color: activeTab === tab ? '#fff' : '#1a2340',
            fontWeight: activeTab === tab ? '600' : '500',
            border: 'none',
            borderRadius: '4px',
            fontSize: '0.75rem',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}
