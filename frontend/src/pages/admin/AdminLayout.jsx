// src/pages/admin/AdminLayout.jsx
import { NavLink, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import logo from "../../assets/logo.png";

const NAV = [
    { to: "/admin/dashboard", label: "Dashboard" },
    { to: "/admin/auctions", label: "Auctions" },
];

// Shared top bar + page container for every admin page.
// `actions` = extra buttons for the right side of the bar (optional).
const AdminLayout = ({ actions, children }) => {
    const { logout } = useAuth();
    const navigate = useNavigate()

    return (
        <div className="min-h-screen bg-[#f1f6ee]">
            <header className="sticky top-0 z-10 border-b border-green-900/10 bg-white/90 backdrop-blur">
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-3">
                            <img src={logo} alt="Agri2Bid" onClick={() => navigate("/")} className="h-17 w-17 object-contain hover:cursor-pointer" />
                            <div className="leading-tight">
                                {/* <p className="text-sm font-bold text-green-900">Agri2Bid</p> */}
                                {/* <p className="text-xs text-gray-500">Admin panel</p> */}
                            </div>
                        </div>

                        <nav className="flex gap-1">
                            {NAV.map((item) => (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    className={({ isActive }) =>
                                        `rounded-full px-4 py-1.5 text-sm font-semibold transition ${isActive
                                            ? "bg-green-800 text-white"
                                            : "text-gray-600 hover:bg-green-50"
                                        }`
                                    }
                                >
                                    {item.label}
                                </NavLink>
                            ))}
                        </nav>
                    </div>

                    <div className="flex items-center gap-2">
                        {actions}
                        <button
                            type="button"
                            onClick={logout}
                            className="flex items-center gap-2 rounded-xl bg-green-800 px-3 py-2 text-sm font-semibold text-white transition hover:bg-green-900"
                        >
                            <LogOut size={15} />
                            Logout
                        </button>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">{children}</main>
        </div>
    );
};

export default AdminLayout;