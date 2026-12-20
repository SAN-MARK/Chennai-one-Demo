import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { X, QrCode, Hash, CheckCircle2, Bus, Ticket } from 'lucide-react';

interface QrScannerOverlayProps {
  initialMode?: 'otp' | 'scan';
  onClose: () => void;
  onSuccess?: (ticketInfo: { source: string; destination: string; price: number; code: string }) => void;
}

export const QrScannerOverlay: React.FC<QrScannerOverlayProps> = ({
  initialMode = 'otp',
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'otp' | 'scan'>(initialMode);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '']);
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'success'>(
    initialMode === 'scan' ? 'scanning' : 'idle'
  );
  const [validatedCode, setValidatedCode] = useState('');
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Focus first OTP box when switching to OTP mode
  useEffect(() => {
    if (mode === 'otp' && scanState !== 'success') {
      inputRefs.current[0]?.focus();
    }
  }, [mode, scanState]);

  // Simulate QR camera scan completion
  useEffect(() => {
    if (mode !== 'scan' || scanState !== 'scanning') return;
    const timer = setTimeout(() => {
      const code = `MTC-${Math.floor(1000 + Math.random() * 9000)}`;
      setValidatedCode(code);
      setScanState('success');
      if (onSuccess) {
        onSuccess({
          source: 'TAMBARAM WEST',
          destination: 'MEDAVAKKAM RD.JN',
          price: 19,
          code,
        });
      }
    }, 2200);
    return () => clearTimeout(timer);
  }, [mode, scanState, onSuccess]);

  const handleOtpChange = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = cleaned;
    setOtpDigits(next);

    if (cleaned && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }

    if (cleaned && index === 3 && next.every((d) => d !== '')) {
      const code = next.join('');
      setValidatedCode(`OTP-${code}`);
      setScanState('success');
      if (onSuccess) {
        onSuccess({
          source: 'VELACHERY',
          destination: 'GURU NANAK COLLEGE',
          price: 15,
          code: `OTP-${code}`,
        });
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleModeSwitch = (nextMode: 'otp' | 'scan') => {
    setMode(nextMode);
    if (nextMode === 'scan') {
      setScanState('scanning');
    } else {
      setScanState('idle');
      setOtpDigits(['', '', '', '']);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.2 }}
      className="absolute inset-0 z-50 bg-[#0b1020]/96 backdrop-blur-md flex flex-col justify-between p-5 pt-10 pb-8 text-white select-none"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10px] font-sans font-bold uppercase tracking-[0.16em] text-[#7ca4ff]">
            Chennai One
          </span>
          <h2 className="text-xl font-sans font-extrabold text-white leading-tight mt-0.5">
            {mode === 'otp' ? 'Enter Bus OTP' : 'Scan Bus Ticket QR'}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close scanner"
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Mode Switcher Pill */}
      {scanState !== 'success' && (
        <div className="mt-5 mx-auto bg-white/10 p-1 rounded-full flex items-center gap-1 border border-white/10 w-full max-w-[280px]">
          <button
            type="button"
            onClick={() => handleModeSwitch('otp')}
            className={`flex-1 py-2 rounded-full text-xs font-sans font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mode === 'otp'
                ? 'bg-gradient-to-r from-[#1f8cff] to-[#6a4cff] text-white shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Hash className="w-3.5 h-3.5" /> Bus OTP
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('scan')}
            className={`flex-1 py-2 rounded-full text-xs font-sans font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mode === 'scan'
                ? 'bg-gradient-to-r from-[#1f8cff] to-[#6a4cff] text-white shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" /> Scan QR
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center my-6">
        {scanState === 'success' ? (
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-[300px] bg-white text-slate-900 rounded-[28px] p-6 text-center shadow-2xl space-y-3"
          >
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-sans font-extrabold text-slate-900">
              {mode === 'otp' ? 'Bus OTP Verified!' : 'Ticket Scanned!'}
            </h3>
            <p className="text-xs font-sans text-slate-500">
              Added to your Tickets list for immediate travel.
            </p>
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3 text-left space-y-1.5">
              <div className="flex items-center justify-between text-xs font-sans">
                <span className="text-slate-500 font-medium flex items-center gap-1">
                  <Bus className="w-3.5 h-3.5 text-[#4a5cff]" /> Verification Code
                </span>
                <span className="font-mono font-bold text-slate-900">{validatedCode}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-sans">
                <span className="text-slate-500 font-medium flex items-center gap-1">
                  <Ticket className="w-3.5 h-3.5 text-[#f04832]" /> Status
                </span>
                <span className="font-bold text-emerald-600">Active</span>
              </div>
            </div>
          </motion.div>
        ) : mode === 'otp' ? (
          <div className="w-full max-w-[310px] space-y-5 text-center">
            <p className="text-sm font-sans text-slate-300 leading-relaxed">
              Enter the 4-digit OTP displayed on the bus conductor sticker or screen.
            </p>

            <div className="flex items-center justify-center gap-3">
              {otpDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  aria-label={`OTP digit ${idx + 1}`}
                  className="w-14 h-16 rounded-2xl bg-white/10 border-2 border-white/20 focus:border-[#4a5cff] focus:bg-white/15 text-center text-2xl font-sans font-extrabold text-white outline-none transition-all"
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setOtpDigits(['2', '8', '4', '1']);
                setValidatedCode('OTP-2841');
                setScanState('success');
                if (onSuccess) {
                  onSuccess({
                    source: 'VELACHERY',
                    destination: 'GURU NANAK COLLEGE',
                    price: 15,
                    code: 'OTP-2841',
                  });
                }
              }}
              className="text-xs font-sans font-semibold text-[#8ab4ff] underline cursor-pointer"
            >
              Use demo OTP (2841)
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="relative w-64 h-64 rounded-[32px] bg-white/5 border border-white/15 flex items-center justify-center overflow-hidden">
              {/* Glowing blue-violet corner brackets */}
              <span className="absolute top-4 left-4 w-9 h-9 border-t-4 border-l-4 border-[#3b82f6] rounded-tl-2xl" />
              <span className="absolute top-4 right-4 w-9 h-9 border-t-4 border-r-4 border-[#6366f1] rounded-tr-2xl" />
              <span className="absolute bottom-4 left-4 w-9 h-9 border-b-4 border-l-4 border-[#6366f1] rounded-bl-2xl" />
              <span className="absolute bottom-4 right-4 w-9 h-9 border-b-4 border-r-4 border-[#7c3aed] rounded-br-2xl" />

              {/* Sweeping scan line */}
              <motion.div
                animate={{ y: [-92, 92, -92] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="w-48 h-1 rounded-full bg-gradient-to-r from-[#1f8cff] via-white to-[#6a4cff] shadow-[0_0_16px_rgba(79,70,229,0.9)]"
              />
              <QrCode className="absolute w-16 h-16 text-white/30" />
            </div>
            <p className="text-xs font-sans text-slate-300 text-center max-w-[240px]">
              Point your camera at the MTC bus QR sticker inside the vehicle.
            </p>
          </div>
        )}
      </div>

      {/* Footer CTA */}
      <div>
        {scanState === 'success' ? (
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#1f8cff] via-[#4a5cff] to-[#6a4cff] text-white font-sans font-bold text-sm shadow-lg active:scale-[0.98] transition-transform cursor-pointer"
          >
            Done & View Tickets
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-full bg-white/10 hover:bg-white/15 text-white font-sans font-semibold text-sm transition-colors cursor-pointer"
          >
            Cancel
          </button>
        )}
      </div>
    </motion.div>
  );
};

export default QrScannerOverlay;
