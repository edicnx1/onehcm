import Image from 'next/image';

interface FicheHeaderProps {
  logoSrc?: string;
  companyName?: string;
}

export function FicheHeader({
  logoSrc = '/assets/images/logo/logo-seeg.png',
  companyName = "SOCIÉTÉ D'ÉNERGIE ET D'EAU DU GABON",
}: FicheHeaderProps) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '2rem',
      }}
    >
      <div
        style={{
          width: '120px',
          height: '120px',
          backgroundColor: '#e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#64748b',
          fontWeight: '600',
          fontSize: '0.85rem',
        }}
      >
        PHOTO
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Image
          src={logoSrc}
          alt="Logo SEEG"
          width={50}
          height={60}
          style={{ objectFit: 'contain', marginBottom: '0.5rem' }}
        />
        <span
          style={{
            fontSize: '0.6rem',
            fontWeight: '700',
            color: '#173F7A',
            letterSpacing: '0.05em',
          }}
        >
          {companyName}
        </span>
      </div>
    </div>
  );
}
