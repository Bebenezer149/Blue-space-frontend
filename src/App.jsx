// import { useState } from 'react'
// import reactLogo from './assets/react.svg'
// import viteLogo from './assets/vite.svg'
// import heroImg from './assets/hero.png'
// import './App.css'
import { Routes, Route, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect } from "react";
// import Header from "./Components/Header";
// import Store from "./Pages/Store";
import ProtectedRoute from "./Components/ProtectedRoute";
import ToastViewport from "./Components/ToastViewport";
import InstallAppPrompt from "./Components/InstallAppPrompt";
import SEO from "./Components/SEO";
import { API_URL } from "./config";
import { getVisitorId, trackPlatformEvent } from "./storeTracking";

const ForgotPassword = lazy(() => import("./Pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./Pages/ResetPassword"));
const Profile = lazy(() => import("./Pages/Profile"));
const Landing = lazy(() => import("./Pages/Landing"));
const Marketplace = lazy(() => import("./Pages/Marketplace"));
const SuccessPage = lazy(() => import("./Pages/SuccessPage"));
const Transactions = lazy(() => import("./Pages/Transactions"));
const Insights = lazy(() => import("./Pages/Insights"));
const BuyForMe = lazy(() => import("./Pages/BuyForMe"));
const Dashboard = lazy(() => import("./Pages/Dashboard"));
const ProductPage = lazy(() => import("./Pages/ProductPage"));
const OrderManager = lazy(() => import("./Pages/OrderManager"));
const ViewOrder = lazy(() => import("./Pages/ViewOrder"));
const OrderConfirmation = lazy(() => import("./Pages/OrderConfirmation"));
const BuyerOrders = lazy(() => import("./Pages/BuyerOrders"));
const BuyerLogin = lazy(() => import("./Pages/BuyerLogin"));
const Store = lazy(() => import("./Pages/Store"));
const TermsAndConditions = lazy(() => import("./Pages/TermsAndConditions"));
const PrivacyPolicy = lazy(() => import("./Pages/PrivacyPolicy"));
const AdminDashboard = lazy(() => import("./Pages/AdminDashboard"));
const StockUp = lazy(() => import("./Pages/StockUp"));

const adminDashboardPath = "room/admin";

const routeSEO = {
  "/": {
    title: "Blue Space | Online Store Builder and Marketplace in Ghana",
    description:
      "Create a free online store, share your products, and manage orders with Blue Space, a marketplace built for businesses in Ghana.",
  },
  "/marketplace": {
    title: "Shop Ghanaian Stores and Products | Blue Space Marketplace",
    description:
      "Discover products and independent online stores across Ghana on the Blue Space marketplace.",
  },
  "/login": {
    title: "Sign In | Blue Space",
    description: "Sign in to manage your Blue Space online store.",
    noIndex: true,
  },
  "/register": {
    title: "Create Your Online Store | Blue Space",
    description: "Create your Blue Space account and start building your online store.",
    noIndex: true,
  },
  "/forgot-password": {
    title: "Reset Your Password | Blue Space",
    description: "Request a password reset for your Blue Space account.",
    noIndex: true,
  },
  "/reset-password": {
    title: "Choose a New Password | Blue Space",
    description: "Set a new password for your Blue Space account.",
    noIndex: true,
  },
  "/terms": {
    title: "Terms and Conditions | Blue Space",
    description: "Read the terms governing use of the Blue Space marketplace.",
  },
  "/privacy": {
    title: "Privacy Policy | Blue Space",
    description: "Learn how Blue Space collects and uses personal data.",
  },
};

function RouteSEO() {
  const { pathname } = useLocation();

  // These pages set their own metadata.
  if (pathname.startsWith("/store/") || pathname.startsWith("/buy-for-me/")) return null;

  const page = routeSEO[pathname];
  const metadata = page || {
    title: "Blue Space",
    description: "Manage your Blue Space online store.",
    noIndex: true,
  };
  const structuredData =
    pathname === "/"
      ? {
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": "https://www.bluespace.live/#organization",
              name: "Blue Space",
              url: "https://www.bluespace.live/",
            },
            {
              "@type": "WebSite",
              "@id": "https://www.bluespace.live/#website",
              name: "Blue Space",
              url: "https://www.bluespace.live/",
              publisher: { "@id": "https://www.bluespace.live/#organization" },
            },
          ],
        }
      : undefined;

  return <SEO {...metadata} structuredData={structuredData} />;
}

function PlatformVisitTracker() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname === "/") trackPlatformEvent("landing_page_viewed");
    if (adminDashboardPath && pathname === `/${adminDashboardPath}`) return;

    const staticPaths = new Set([
      "/", "/marketplace", "/login", "/register", "/dashboard", "/products",
      "/add-products", "/order-manager", "/insights", "/transactions",
      "/preview-order", "/forgot-password", "/reset-password", "/terms",
      "/privacy", "/profile", "/success",
    ]);
    const safePath = pathname.startsWith("/store/")
      ? "/store/:slug"
      : pathname.startsWith("/buy-for-me/")
        ? "/buy-for-me/:token"
        : pathname.startsWith("/confirm-order/")
          ? "/confirm-order/:token"
          : staticPaths.has(pathname) ? pathname : "/other";

    fetch(`${API_URL}/platform-visits`, {
      method: "POST",
      keepalive: true,
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ visitor_id: getVisitorId(), path: safePath }),
    }).catch((error) => console.warn("Platform visit tracking failed.", error));
  }, [pathname]);

  return null;
}

function App() {
  return (
    <>
      <RouteSEO />
      <PlatformVisitTracker />
      <ToastViewport />
      <InstallAppPrompt />
      <Suspense fallback={<div role="status" className="p-8 text-center text-slate-600">Loading...</div>}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Landing authMode="login" />} />
        <Route path="/buyer-login" element={<BuyerLogin />} />
        <Route path="/marketplace" element={<Marketplace />} />

        <Route path="/register" element={<Landing authMode="register" />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/products"
          element={
            <ProtectedRoute>
              <ProductPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/stock-up"
          element={
            <ProtectedRoute role="SELLER">
              <StockUp />
            </ProtectedRoute>
          }
        />
        <Route
          path="/add-products"
          element={
            <ProtectedRoute>
              <ProductPage addOpen />
            </ProtectedRoute>
          }
        />
        <Route
          path="/order-manager"
          element={
            <ProtectedRoute>
              <OrderManager />
            </ProtectedRoute>
          }
        />
        <Route
          path="/insights"
          element={
            <ProtectedRoute>
              <Insights />
            </ProtectedRoute>
          }
        />
        <Route
          path="/transactions"
          element={
            <ProtectedRoute>
              <Transactions />
            </ProtectedRoute>
          }
        />
        <Route
          path="/preview-order"
          element={
            <ProtectedRoute>
              <ViewOrder />
            </ProtectedRoute>
          }
        />
        <Route path="/store/:slug" element={<Store />} />
        <Route path="/buy-for-me/:token" element={<BuyForMe />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/terms" element={<TermsAndConditions />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        {/* <Route path="/flowbite-test" element={<div className="min-h-screen bg-gray-100 p-8"><Buttons /></div>} /> */}
        <Route path="/success" element={<SuccessPage />} />
        {/* <Route path="/order-confirmation" element={<OrderConfirmation />} /> */}
        <Route path="/confirm-order/:token" element={<OrderConfirmation />} />
        <Route
          path="/my-orders"
          element={
            <ProtectedRoute role="BUYER" loginTo="/buyer-login">
              <BuyerOrders />
            </ProtectedRoute>
          }
        />
        {adminDashboardPath && <Route path={`/${adminDashboardPath}`} element={<AdminDashboard />} />}
        
      </Routes>
      </Suspense>
    </>
  );
}

export default App;
