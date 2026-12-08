import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  HiOutlineChartBar,
  HiOutlineClipboardList,
  HiOutlineCreditCard,
  HiOutlineCube,
  HiOutlineDotsHorizontal,
  HiOutlineHome,
  HiOutlineLogout,
  HiOutlineUserCircle,
} from "react-icons/hi";
import { API_URL } from "../config";

function Header() {
  const [openMore, setOpenMore] = useState(false);
  const [image, setImage] = useState("");
  const location = useLocation();

  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  const navItems = [
    { to: "/dashboard", label: "Home", icon: HiOutlineHome },
    { to: "/products", label: "Products", icon: HiOutlineCube },
    { to: "/order-manager", label: "Orders", icon: HiOutlineClipboardList },
    { to: "/insights", label: "Insights", icon: HiOutlineChartBar },
    { to: "/transactions", label: "Transactions", icon: HiOutlineCreditCard },
    { to: "/profile", label: "Profile", icon: HiOutlineUserCircle },
  ];

  const isActive = (path) => {
    if (path === "/dashboard") {
      return location.pathname === "/dashboard";
    }
    return location.pathname.startsWith(path);
  };
  const moreIsActive = isActive("/transactions");

  function Logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("slug");
    navigate("/login");
  }

  useEffect(() => {
    fetch(`${API_URL}/user`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((res) => {
        setImage(res.user.profile_picture);
      })
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    const root = document.getElementById("root");
    root?.classList.add("has-seller-bottom-nav");
    return () => root?.classList.remove("has-seller-bottom-nav");
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full bg-white">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-4 py-1.5">
        <Link
          to="/dashboard"
          className="flex items-center gap-2 group"
        >
          <span className="text-xl md:text-2xl font-extrabold text-blue-700 group-hover:scale-105 duration-300 inline-block">
            Blue Space
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center text-base lg:text-lg text-gray-700 gap-6 lg:gap-10">
          {navItems.map((item) => (
            <Link key={item.to} to={item.to}>
              <button
                className={`cursor-pointer transition-all duration-200 relative py-1 ${
                  isActive(item.to)
                    ? "text-blue-500 font-semibold"
                    : "hover:text-blue-400"
                }`}
              >
                {item.label}
                {isActive(item.to) && (
                  <span className="absolute left-0 right-0 -bottom-1 h-0.5 rounded-full bg-blue-500 animate-fade-in" />
                )}
              </button>
            </Link>
          ))}
        </div>

        {/* Desktop Actions */}
        <div className="hidden md:flex gap-4 items-center">
          <button
            onClick={Logout}
            className="px-4 py-2 rounded-md bg-blue-600 text-white cursor-pointer hover:bg-blue-500"
          >
            Logout
          </button>

          <Link to={"/profile"}>
            <div className="h-14 w-14 border rounded-full border-slate-400 text-slate-400 cursor-pointer hover:text-blue-400 hover:border-blue-400 overflow-hidden flex items-center justify-center">
              {image ? (
                <img
                  className="h-full w-full rounded-full object-cover"
                  src={image}
                  alt="Profile"
                />
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="size-6"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                  />
                </svg>
              )}
            </div>
          </Link>
        </div>

        <Link
          to="/profile"
          aria-label="Your profile"
          className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full text-slate-400 transition-colors hover:text-blue-600 md:hidden"
        >
          {image ? (
            <img className="h-full w-full object-cover" src={image} alt="" />
          ) : (
            <HiOutlineUserCircle className="h-8 w-8" aria-hidden="true" />
          )}
        </Link>
      </div>
      <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-50 mx-auto max-w-lg md:hidden">
        {openMore && (
          <div
            className="absolute bottom-full right-0 mb-3 w-56 rounded-3xl border border-white/45 bg-white/30 p-2 shadow-[0_12px_36px_rgba(15,23,42,0.2)] backdrop-blur-2xl"
            role="menu"
            aria-label="More seller navigation"
          >
            {navItems.slice(4, 5).map((item) => (
              <Link
                key={item.to}
                to={item.to}
                role="menuitem"
                onClick={() => setOpenMore(false)}
                className={`flex items-center gap-3 rounded-2xl px-3 py-3 text-sm transition-colors ${
                  isActive(item.to)
                    ? "bg-blue-50 font-semibold text-blue-700"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <item.icon className="h-5 w-5" aria-hidden="true" />
                {item.label}
              </Link>
            ))}
            <button
              type="button"
              role="menuitem"
              onClick={Logout}
              className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
            >
              <HiOutlineLogout className="h-5 w-5" aria-hidden="true" />
              Logout
            </button>
          </div>
        )}

        <nav
          aria-label="Seller navigation"
          className="rounded-full border border-white/30 bg-white/10 p-1.5 shadow-[0_8px_32px_rgba(15,23,42,0.18)] backdrop-blur-2xl"
        >
          <div className="flex items-stretch justify-around">
            {navItems.slice(0, 4).map((item) => (
              <Link
                key={item.to}
                to={item.to}
                aria-current={isActive(item.to) ? "page" : undefined}
                onClick={() => setOpenMore(false)}
                className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-full px-1 py-2 text-[10px] font-medium leading-tight transition-colors sm:text-[11px] ${
                  isActive(item.to)
                    ? "bg-blue-500/10 text-blue-700"
                    : "text-slate-600 hover:bg-white/15 hover:text-blue-700"
                }`}
              >
                <item.icon className="h-5 w-5 shrink-0 text-slate-400" strokeWidth={1.5} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            ))}
            <button
              type="button"
              aria-expanded={openMore}
              aria-haspopup="menu"
              onClick={() => setOpenMore((isOpen) => !isOpen)}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-full px-1 py-2 text-[10px] font-medium leading-tight transition-colors sm:text-[11px] ${
                openMore || moreIsActive
                  ? "bg-blue-500/10 text-blue-700"
                  : "text-slate-600 hover:bg-white/15 hover:text-blue-700"
              }`}
            >
              <HiOutlineDotsHorizontal className="h-5 w-5 shrink-0 text-slate-400" strokeWidth={1.5} aria-hidden="true" />
              <span>More</span>
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}

export default Header;
