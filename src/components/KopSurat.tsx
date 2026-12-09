"use client";

import React from "react";
import { OrganizationSettings } from "@/types/simaris";

interface KopSuratProps {
  org: OrganizationSettings;
  mode: "panitia" | "pengurus" | "peserta";
  activityName: string;
  headerYear?: string;
  compact?: boolean;
}

export function KopSurat({
  org,
  mode,
  activityName,
  headerYear,
  compact = false,
}: KopSuratProps) {
  return (
    <div className="mb-4">
      <div className="flex items-center gap-3 pb-1.5">
        <div className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-fkmt.jpeg"
            alt="Logo FKMT Gorontalo"
            className={compact ? "h-16 w-16 object-contain" : "h-20 w-20 object-contain"}
          />
        </div>
        <div className="flex-1 text-center font-serif leading-tight text-black">
          {mode === "panitia" && (
            <>
              <div className={compact ? "text-[13px] font-bold" : "text-[14px] font-bold"}>
                PANITIA PELAKSANA
              </div>
              <div
                className={
                  compact
                    ? "text-[13px] font-bold uppercase"
                    : "text-[14px] font-bold uppercase"
                }
              >
                {activityName}
              </div>
            </>
          )}
          {mode === "peserta" && (
            <>
              <div className="text-[14px] font-bold">PESERTA PELAKSANA</div>
              <div className="text-[14px] font-bold uppercase">{activityName}</div>
            </>
          )}
          <div
            className={
              compact
                ? "text-[13px] font-bold uppercase"
                : "text-[14px] font-bold uppercase"
            }
          >
            {org.org_name}
          </div>
          <div
            className={
              compact
                ? "text-[13px] font-bold uppercase"
                : "text-[14px] font-bold uppercase"
            }
          >
            {org.org_city}
          </div>
          {headerYear && headerYear.trim() !== "" && (
            <div className={compact ? "text-[13px] font-bold" : "text-[14px] font-bold"}>
              {headerYear.trim()}
            </div>
          )}
          <div className="mt-0.5 text-[10px] italic">
            Sekretariat: {org.secretariat_address} No. Telp. {org.phone}
          </div>
        </div>
      </div>
      <div className="border-t-[3px] border-b border-black py-[1px]" />
    </div>
  );
}
