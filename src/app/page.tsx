"use client";

import Image from "next/image";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Inicio() {
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      router.replace(data.session ? "/dashboard" : "/login");
    })();
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-duo-panel px-6 dark:bg-[#08090D]">
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#1a0a10]">
          <Image
            src="/logo-claret-eagle-v2.jpg"
            alt="Logo EduClaret"
            width={56}
            height={56}
            unoptimized
            priority
            className="h-12 w-12 object-contain"
          />
        </span>
        <div>
          <p className="titulo-editorial text-lg text-duo-ink dark:text-white">EduClaret</p>
          <p className="mt-1 text-[11px] font-semibold text-duo-muted dark:text-[#A28E96]">
            Cargando tu ruta…
          </p>
        </div>
      </div>
    </main>
  );
}
