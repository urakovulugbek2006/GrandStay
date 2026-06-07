"use client";
import Link from "next/link";
import type { RoomResponse } from "@/types";
import RoomVisual, { styleLabel } from "./RoomVisual";

export default function RoomCard({
  room,
  index = 0,
  query = "",
}: {
  room: RoomResponse;
  index?: number;
  query?: string;
}) {
  return (
    <Link
      href={`/guest/rooms/${room.id}${query}`}
      className="group block overflow-hidden rounded border border-navy-700 bg-navy-800 transition-all duration-200 hover:-translate-y-0.5 hover:border-navy-500 hover:shadow-xl hover:shadow-black/20"
    >
      <RoomVisual
        style={room.style}
        seed={index}
        className="h-40 w-full transition-transform duration-300 group-hover:scale-[1.02]"
      />
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-serif text-lg text-white">
              {styleLabel(room.style)}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Room {room.roomNumber} · Floor {room.floor}
            </p>
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold text-gold-400">
              ${room.pricePerNight}
            </p>
            <p className="text-[11px] text-slate-500">per night</p>
          </div>
        </div>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-400">
          {room.description}
        </p>

        <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m6-1.13a4 4 0 10-4-4 4 4 0 004 4z" />
            </svg>
            Sleeps {room.capacity}
          </span>
          {room.isSmokingAllowed ? (
            <span>Smoking</span>
          ) : (
            <span>Non-smoking</span>
          )}
          <span className="ml-auto font-medium text-gold-500 opacity-0 transition-opacity group-hover:opacity-100">
            View →
          </span>
        </div>
      </div>
    </Link>
  );
}
