import { X } from 'lucide-react';
import { MOCK_SIMULATION_ANOMALIES } from '../types/calcul-page.types';

interface CalculSimulationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CalculSimulationModal({
  isOpen,
  onClose,
}: CalculSimulationModalProps) {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        width: '500px',
        background: '#fff',
        boxShadow: '-5px 0 25px rgba(0,0,0,0.1)',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          padding: '1.5rem',
          borderBottom: '1px solid #e8edf5',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <h2
            style={{
              fontSize: '1.1rem',
              fontWeight: '700',
              color: '#1a2340',
              margin: 0,
            }}
          >
            Simulation d&apos;impact
          </h2>
          <span
            style={{
              fontSize: '0.75rem',
              background: '#f1f5f9',
              padding: '0.2rem 0.6rem',
              borderRadius: '20px',
              color: '#6b7a99',
              fontWeight: '600',
            }}
          >
            Novembre 2025
          </span>
        </div>
        <button
          style={{
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            color: '#6b7a99',
          }}
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>

      <div style={{ padding: '1.5rem', flex: 1, overflowY: 'auto' }}>
        <h3
          style={{
            fontSize: '0.85rem',
            fontWeight: '700',
            color: '#173F7A',
            margin: '0 0 1rem',
          }}
        >
          Résumé de l&apos;impact global
        </h3>
        <div
          style={{
            fontSize: '0.75rem',
            color: '#374660',
            marginBottom: '0.5rem',
          }}
        >
          <strong>Masse salariale estimée :</strong> 1 248 750 000 FCFA
        </div>
        <div
          style={{
            fontSize: '0.75rem',
            color: '#374660',
            marginBottom: '0.5rem',
          }}
        >
          <strong>Nombre d&apos;employés traités :</strong> 4 478 / 4 500
          (99,7%)
        </div>
        <div
          style={{
            fontSize: '0.75rem',
            color: '#374660',
            marginBottom: '2rem',
          }}
        >
          <strong>Variation vs Octobre 2025 :</strong>{' '}
          <span style={{ color: '#ef4444', fontWeight: '600' }}>
            + 4,8 % (+57 300 000 FCFA)
          </span>
        </div>

        <h3
          style={{
            fontSize: '0.85rem',
            fontWeight: '700',
            color: '#173F7A',
            margin: '0 0 1rem',
          }}
        >
          Tableau des anomalies anticipées
        </h3>
        <table
          style={{
            width: '100%',
            fontSize: '0.7rem',
            textAlign: 'left',
            borderCollapse: 'collapse',
            marginBottom: '2rem',
          }}
        >
          <thead>
            <tr
              style={{
                borderBottom: '1px solid #e8edf5',
                color: '#6b7a99',
              }}
            >
              <th style={{ padding: '0.5rem 0', fontWeight: '600' }}>
                Anomalie / Alerte
              </th>
              <th style={{ padding: '0.5rem 0', fontWeight: '600' }}>Niveau</th>
              <th style={{ padding: '0.5rem 0', fontWeight: '600' }}>Statut</th>
              <th
                style={{
                  padding: '0.5rem 0',
                  fontWeight: '600',
                  textAlign: 'right',
                }}
              >
                Impact estimé
              </th>
            </tr>
          </thead>
          <tbody>
            {MOCK_SIMULATION_ANOMALIES.map((anomaly, i) => (
              <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td
                  style={{
                    padding: '0.75rem 0',
                    color: '#1a2340',
                    fontWeight: '500',
                  }}
                >
                  {anomaly.anomalie}
                </td>
                <td style={{ padding: '0.75rem 0', color: '#6b7a99' }}>
                  {anomaly.niveau}
                </td>
                <td style={{ padding: '0.75rem 0' }}>
                  <span
                    style={{
                      background: '#fee2e2',
                      color: '#ef4444',
                      padding: '0.2rem 0.5rem',
                      borderRadius: '4px',
                      fontSize: '0.6rem',
                      fontWeight: '600',
                    }}
                  >
                    {anomaly.statut}
                  </span>
                </td>
                <td
                  style={{
                    padding: '0.75rem 0',
                    color: '#1a2340',
                    fontWeight: '600',
                    textAlign: 'right',
                  }}
                >
                  {anomaly.impact}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3
          style={{
            fontSize: '0.85rem',
            fontWeight: '700',
            color: '#173F7A',
            margin: '0 0 1rem',
          }}
        >
          Simulation financière
        </h3>
        <div
          style={{
            background: '#f8fafc',
            padding: '1.5rem',
            borderRadius: '8px',
            border: '1px solid #e8edf5',
          }}
        >
          <div
            style={{
              fontSize: '0.75rem',
              color: '#374660',
              marginBottom: '0.5rem',
              fontWeight: '600',
            }}
          >
            Impact estimé sur le net à payer moyen :
          </div>
          <div
            style={{
              fontSize: '0.85rem',
              color: '#1a2340',
              fontWeight: '700',
              marginBottom: '1rem',
            }}
          >
            +15 500 FCFA par employé
          </div>

          <div
            style={{
              fontSize: '0.75rem',
              color: '#374660',
              marginBottom: '0.5rem',
              fontWeight: '600',
            }}
          >
            Coût total pour l&apos;entreprise :
          </div>
          <div
            style={{
              fontSize: '0.85rem',
              color: '#ef4444',
              fontWeight: '700',
              marginBottom: '1.5rem',
            }}
          >
            +89 500 000 FCFA appliqué à tous
          </div>

          <div
            style={{
              fontSize: '0.75rem',
              color: '#6b7a99',
              fontStyle: 'italic',
            }}
          >
            Commentaire : L&apos;augmentation provient principalement de la
            nouvelle prime d&apos;assiduité de 5%.
          </div>
        </div>
      </div>

      <div
        style={{
          padding: '1.5rem',
          borderTop: '1px solid #e8edf5',
          display: 'flex',
          justifyContent: 'flex-end',
        }}
      >
        <button
          className="ep-btn ep-btn--primary"
          style={{ background: '#173F7A' }}
          onClick={onClose}
        >
          Fermer
        </button>
      </div>
    </div>
  );
}
