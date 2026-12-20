import React from 'react';
import { Bus } from 'lucide-react';
import { Bus3DIcon } from './TransitIllustrations';

export interface TicketItem {
  id: string;
  ticketCodeId?: string;
  busCode?: string;
  routeNumber?: string;
  tier?: string;
  passengers?: number;
  expiresAt?: number;
  category: string;
  source: string;
  destination: string;
  price: number;
  date: string;
  time: string;
  status: 'Expired' | 'Active';
}

export const INITIAL_PAST_TICKETS: TicketItem[] = [
  {
    id: 'TKT-101',
    ticketCodeId: '20382491',
    busCode: 'J2111',
    routeNumber: '37',
    tier: 'Delux',
    passengers: 1,
    category: 'BUS',
    source: 'Tambaram West Bus Stand',
    destination: 'MEDAVAKKAM RD.JN',
    price: 19,
    date: 'Dec 2, 2026',
    time: '1:36 PM',
    status: 'Expired',
  },
  {
    id: 'TKT-102',
    ticketCodeId: '20379104',
    busCode: 'S4821',
    routeNumber: '102',
    tier: 'Ordinary',
    passengers: 1,
    category: 'BUS',
    source: 'MANNIVAKKAM W.TANK',
    destination: 'TAMBARAM VETTRI NAGAR',
    price: 8,
    date: 'Nov 23, 2026',
    time: '1:09 PM',
    status: 'Expired',
  },
  {
    id: 'TKT-103',
    ticketCodeId: '20364819',
    busCode: 'K1940',
    routeNumber: '570',
    tier: 'AC',
    passengers: 1,
    category: 'BUS',
    source: 'SHOLINGANALLUR P.U.OFFICE',
    destination: 'PUTHUNAGAR',
    price: 15,
    date: 'Jul 18, 2026',
    time: '3:50 PM',
    status: 'Expired',
  },
  {
    id: 'TKT-104',
    ticketCodeId: '20351280',
    busCode: 'I3012',
    routeNumber: '21G',
    tier: 'Express',
    passengers: 1,
    category: 'BUS',
    source: 'VELACHERY',
    destination: 'GURU NANAK COLLEGE',
    price: 33,
    date: 'Jun 17, 2026',
    time: '10:01 AM',
    status: 'Expired',
  },
  {
    id: 'TKT-105',
    ticketCodeId: '20348902',
    busCode: 'L7720',
    routeNumber: 'M70',
    tier: 'Delux',
    passengers: 1,
    category: 'BUS',
    source: 'Tambaram West Bus Stand',
    destination: 'Sithalapakkam',
    price: 25,
    date: 'Apr 28, 2026',
    time: '2:24 PM',
    status: 'Expired',
  },
  {
    id: 'TKT-106',
    ticketCodeId: '20341015',
    busCode: 'J1104',
    routeNumber: '19B',
    tier: 'Ordinary',
    passengers: 1,
    category: 'BUS',
    source: 'CHITHALAPAKKAM JUNCTION',
    destination: 'Sithalapakkam',
    price: 5,
    date: 'Mar 22, 2026',
    time: '6:58 PM',
    status: 'Expired',
  },
];

interface TicketSimulatorProps {
  tickets?: TicketItem[];
  onSelectTicket?: (ticket: TicketItem) => void;
}

export default function TicketSimulator({
  tickets = INITIAL_PAST_TICKETS,
  onSelectTicket,
}: TicketSimulatorProps) {
  return (
    <div className="flex flex-col min-h-full bg-[#fafafa] text-slate-800 px-3.5 pt-4 pb-32 font-sans select-none">
      {/* Centered clean screen title matching the screenshot */}
      <h2 className="text-[19px] font-medium text-[#5f6368] tracking-tight text-center mt-1 mb-5">
        Past Tickets
      </h2>

      {/* Vertical List of Ticket Cards */}
      <div className="space-y-3.5">
        {tickets.map((tkt) => {
          const isActive = tkt.status === 'Active';

          return (
            <button
              key={tkt.id}
              type="button"
              onClick={() => onSelectTicket?.(tkt)}
              className={`w-full text-left relative bg-white rounded-[20px] pl-0 pr-4 pt-3.5 pb-3.5 shadow-[0_1px_8px_rgba(15,23,42,0.035)] border overflow-hidden transition-transform active:scale-[0.985] cursor-pointer ${
                isActive ? 'border-emerald-200 ring-1 ring-emerald-100' : 'border-slate-100'
              }`}
            >
              {/* Top Row: Faded left 3D bus + Route details + Fare */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-1.5 min-w-0">
                  {/* Left-peeking 3D isometric white bus with soft fade */}
                  <div className="relative w-[62px] h-[54px] shrink-0 -ml-3 flex items-center justify-center overflow-hidden">
                    <Bus3DIcon
                      className={`w-[78px] h-[58px] max-w-none translate-x-[-4px] ${
                        isActive ? 'opacity-100' : 'opacity-70'
                      }`}
                    />
                    {/* Soft white fade on far left edge */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-white to-transparent"
                    />
                  </div>

                  {/* Category pill + Stops */}
                  <div className="min-w-0 pt-0.5">
                    <div className="inline-flex items-center gap-1.5 mb-1.5">
                      <span className="w-[18px] h-[18px] rounded-full bg-[#fef6d6] flex items-center justify-center text-[#e5b93a]">
                        <Bus className="w-[10.5px] h-[10.5px] fill-current" />
                      </span>
                      <span className="bg-[#fef8df] text-[#e5b93a] text-[10.5px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-[6px] leading-none">
                        {tkt.category}
                      </span>
                      {isActive && tkt.busCode && (
                        <span className="bg-blue-50 text-[#0069e8] text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-[5px] leading-none">
                          {tkt.busCode}
                        </span>
                      )}
                    </div>

                    <h3
                      className={`text-[13.5px] font-semibold tracking-tight leading-snug truncate ${
                        isActive ? 'text-slate-900' : 'text-[#b0b5bc]'
                      }`}
                    >
                      {tkt.source}
                    </h3>

                    <p
                      className={`text-[13.5px] font-semibold tracking-tight uppercase flex items-center gap-1 mt-0.5 leading-snug truncate ${
                        isActive ? 'text-slate-700' : 'text-[#8c9197]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`text-[13px] font-bold shrink-0 ${
                          isActive ? 'text-slate-500' : 'text-[#9aa0a6]'
                        }`}
                      >
                        ↘
                      </span>
                      <span className="truncate">{tkt.destination}</span>
                    </p>
                  </div>
                </div>

                {/* Right Side: Fare Price */}
                <div className="shrink-0 text-right self-center pl-1">
                  <span
                    className={`inline-flex items-baseline gap-0.5 font-sans ${
                      isActive ? 'text-slate-900' : 'text-[#9aa0a6]'
                    }`}
                  >
                    <span className="text-[12px] font-normal">₹</span>
                    <span className="text-[22px] font-medium tracking-tight leading-none">
                      {tkt.price}
                    </span>
                  </span>
                </div>
              </div>

              {/* Subtle Dashed Divider */}
              <div className="border-b border-dashed border-slate-200/80 my-3 ml-4" />

              {/* Bottom Row: Date • Time + Status Pill */}
              <div className="flex items-center justify-between pl-4">
                <div
                  className={`flex items-center gap-2 text-[13px] font-medium ${
                    isActive ? 'text-slate-600' : 'text-[#9aa0a6]'
                  }`}
                >
                  <span>{tkt.date}</span>
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-slate-200 inline-block"
                  />
                  <span>{tkt.time}</span>
                </div>

                <span
                  className={`px-3 py-1 rounded-[10px] text-[12px] font-medium border leading-none ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-white text-[#9aa0a6] border-slate-100'
                  }`}
                >
                  {tkt.status}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
