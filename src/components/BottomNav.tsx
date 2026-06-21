import { NavLink } from "react-router-dom";
import { LayoutGrid, ArrowLeftRight, User, Settings } from "lucide-react";

const items = [
  { to: "/app/album", label: "Álbum", icon: LayoutGrid },
  { to: "/app/matches", label: "Matches", icon: ArrowLeftRight },
  { to: "/app/perfil", label: "Perfil", icon: User },
  { to: "/app/ajustes", label: "Ajustes", icon: Settings },
];

export function BottomNav() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-base/90 backdrop-blur-md"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex max-w-md items-stretch justify-around">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-500 tracking-wide transition-colors duration-150 ${
                isActive ? "text-lime" : "text-faint"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  size={21}
                  strokeWidth={isActive ? 2.2 : 1.7}
                />
                <span className="uppercase">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
