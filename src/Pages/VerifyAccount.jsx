import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import OtpInput from "../Components/OtpInput/OtpInput";
import { useCallback, useEffect, useRef, useState } from "react";
import { API_URL } from "../config";
import { toast } from "../toast";

function VerifyAccount({ phone, onVerified }) {
  const [otpCode, setOtpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const initialOtpSent = useRef(false);

  function onChangeOtp(newOtp) {
    setOtpCode(newOtp);
  }

  const sendOtp = useCallback(async () => {
    if (!phone) {
      throw new Error(
        "A phone number is required to send a verification code.",
      );
    }

    const params = new URLSearchParams({ phone });
    const response = await fetch(`${API_URL}/send-otp?${params}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Unable to send verification code.");
    }

    toast.success("Verification code sent.");
  }, [phone]);

  useEffect(() => {
    if (initialOtpSent.current) return;
    initialOtpSent.current = true;
    sendOtp().catch((error) => {
      toast.error(error.message || "Unable to send verification code.");
    });
  }, [sendOtp]);

  async function handleResendOtp() {
    setSending(true);
    try {
      await sendOtp();
    } catch (error) {
      toast.error(error.message || "Unable to send verification code.");
    } finally {
      setSending(false);
    }
  }

  async function verifyOtp() {
    if (otpCode.length !== 6) {
      toast.error("Enter the 6-digit verification code.");
      return;
    }

    setLoading(true);
    let isVerified = false;
    try {
      const params = {
        otp: otpCode,
        phone: phone,
      };
      const response = await fetch(`${API_URL}/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(params),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      if (result.status === "true" || result.status === true) {
        toast.success("Congratulations, your account has been verified!");
        isVerified = true;
      } else {
        toast.error("Your verification code is invalid. Please try again.");
      }
    } catch {
      toast.error("Couldn't verify the phone number. Please try again.");
    } finally {
      setLoading(false);
    }

    if (isVerified) onVerified();
  }

  return (
    <div className="flex flex-col items-center text-center">
      <div className="h-24 w-24">
        <DotLottieReact
          src="https://lottie.host/3a489ca6-f5c9-4cbe-b00c-4c505c2aa092/yrWhWIBozY.lottie"
          loop
          autoplay
        />
      </div>
      <h2 className="mt-2 text-xl font-bold text-slate-900">Verify your phone number</h2>
      <p className="mt-1 text-sm text-slate-500">
        Enter the 6-digit code we sent by SMS{phone ? ` to ${phone}` : ""}.
      </p>

      <div className="mt-6 flex justify-center">
        <OtpInput length={6} onChangeOTP={onChangeOtp} />
      </div>

      <button
        onClick={verifyOtp}
        type="button"
        disabled={loading}
        className="mt-6 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:bg-blue-400"
      >
        {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
        {loading ? "Verifying" : "Verify"}
      </button>

      <p className="mt-4 text-xs text-slate-500">
        Didn't receive a code?{" "}
        <button
          type="button"
          onClick={handleResendOtp}
          disabled={sending}
          className="cursor-pointer font-semibold text-blue-600 hover:underline disabled:opacity-60"
        >
          {sending ? "Sending..." : "Resend"}
        </button>
      </p>
    </div>
  );
}

export default VerifyAccount;
