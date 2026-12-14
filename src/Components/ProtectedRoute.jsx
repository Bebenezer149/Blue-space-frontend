import { Navigate, useLocation } from "react-router-dom";

export default function ProtectedRoute({ children, role, loginTo = "/login" }) {
  const location = useLocation();

  if (!localStorage.getItem("token") || (role && localStorage.getItem("role") !== role)) {
    return <Navigate to={loginTo} replace state={{ from: location }} />;
  }

  return children;
}
