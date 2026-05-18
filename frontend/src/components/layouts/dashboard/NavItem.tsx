import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface NavItemDef {
  label: string;
  href?: string;
  icon?: React.ReactNode;
  isDisabled?: boolean;
  children?: NavItemDef[];
}

interface NavItemProps {
  item: NavItemDef;
  level?: number;
}

export default function NavItem({ item, level = 0 }: NavItemProps) {
  const pathname = usePathname();
  const hasChildren = !!item.children?.length;

  // Check if current route matches this item or any of its children
  const isActive = item.href ? pathname === item.href : false;
  const isChildActive = item.children?.some((c) => checkActive(c, pathname));

  // Default open if a child is active
  const [open, setOpen] = useState<boolean>(isChildActive ?? false);

  // Helper for deep checking
  function checkActive(node: NavItemDef, path: string): boolean {
    if (node.href && path.startsWith(node.href)) return true;
    if (node.children) return node.children.some((c) => checkActive(c, path));
    return false;
  }

  const pl = level === 0 ? '0.85rem' : `${0.85 + level * 1.2}rem`;
  const itemClass = `db-nav-item ${isActive ? 'db-nav-item--active' : ''} ${hasChildren ? 'db-nav-item--btn' : ''} ${item.isDisabled ? 'db-nav-item--disabled' : ''}`;

  if (item.isDisabled) {
    return (
      <div
        className={itemClass}
        style={{ paddingLeft: pl }}
        title="Bientôt disponible"
      >
        {item.icon && <span className="db-nav-icon">{item.icon}</span>}
        <span className="db-nav-label">{item.label}</span>
        {hasChildren && <ChevronRight size={14} className="db-nav-chevron" />}
      </div>
    );
  }

  if (hasChildren) {
    return (
      <div>
        <button
          onClick={() => setOpen((o) => !o)}
          className={itemClass}
          style={{ paddingLeft: pl }}
        >
          {item.icon && <span className="db-nav-icon">{item.icon}</span>}
          <span className="db-nav-label">{item.label}</span>
          {open ? (
            <ChevronDown size={14} className="db-nav-chevron" />
          ) : (
            <ChevronRight size={14} className="db-nav-chevron" />
          )}
        </button>

        {open && (
          <div className="db-nav-children">
            {item.children!.map((child) => (
              <NavItem key={child.label} item={child} level={level + 1} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <Link href={item.href!} className={itemClass} style={{ paddingLeft: pl }}>
      {item.icon && <span className="db-nav-icon">{item.icon}</span>}
      <span className="db-nav-label">{item.label}</span>
    </Link>
  );
}

export type { NavItemDef };
