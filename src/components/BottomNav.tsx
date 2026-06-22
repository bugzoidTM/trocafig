import { NavLink } from "react-router-dom";
import { LayoutGrid, ArrowLeftRight, MessageCircle, User } from "lucide-react";
import { useNotifications } from "../context/NotificationsContext";

export function BottomNav() {
  const { unreadMessages, newMatches } = useNotifications();

  const items = [
    { to: "/app/album", label: "Álbum", icon: LayoutGrid, badge: 0 },
    { to: "/app/matches", label: "Matches", icon: ArrowLeftRight, badge: newMatches },
    {
      to: "/app/conversas",
      label: "Conversas",
      icon: MessageCircle,
      badge: unreadMessages,
    },
    { to: "/app/perfil", label: "Perfil", icon: User, badge: 0 },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-base/90 backdrop-blur-md"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex max-w-md items-stretch justify-around">
        {items.map(({ to, label, icon: Icon, badge }) => (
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
                <span className="relative">
                  <Icon size={21} strokeWidth={isActive ? 2.2 : 1.7} />
                  {badge > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-coral px-1 font-display text-[9px] font-700 leading-none text-white">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </span>
                <span className="uppercase">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
