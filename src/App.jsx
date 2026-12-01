// import { useState } from 'react'
// import reactLogo from './assets/react.svg'
// import viteLogo from './assets/vite.svg'
// import heroImg from './assets/hero.png'
// import './App.css'
import { Routes, Route, useLocation } from "react-router-dom";
import ForgotPassword from "./Pages/ForgotPassword";
import ResetPassword from "./Pages/ResetPassword";
import Profile from "./Pages/Profile";
import Landing from "./Pages/Landing";
import Marketplace from "./Pages/Marketplace";
import SuccessPage from "./Pages/SuccessPage";
import Transactions from "./Pages/Transactions";
import Insights from "./Pages/Insights";
import BuyForMe from "./Pages/BuyForMe";
// import Header from "./Components/Header";
// import Store from "./Pages/Store";
import Dashboard from "./Pages/Dashboard";
import ProductPage from "./Pages/ProductPage";
import OrderManager from "./Pages/OrderManager";
import ViewOrder from "./Pages/ViewOrder";
import OrderConfirmation from "./Pages/OrderConfirmation";
import Store from "./Pages/Store";
import ProtectedRoute from "./Components/ProtectedRoute";
import ToastViewport from "./Components/ToastViewport";
import SEO from "./Components/SEO";
import TermsAndConditions from "./Pages/TermsAndConditions";
import PrivacyPolicy from "./Pages/PrivacyPolicy";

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

function App() {
  return (
    <>
      <RouteSEO />
      <ToastViewport />
      {/* <Header/> */}
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Landing authMode="login" />} />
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
        
      </Routes>
    </>
  );
}

export default App;
