"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Navbar, Hero } from "./landing/Hero";
import { Grados } from "./landing/Grados";
import { Lab } from "./landing/Lab";
import { Aventura } from "./landing/Aventura";
import { Ruta, type FilaRanking } from "./landing/Ruta";
import { Cierre } from "./landing/Cierre";

export default function Inicio() {
  const [sesion, setSesion] = useState(false);
  const [aciertos, setAciertos] = useState(0);
  const [ranking, setRanking] = useState<FilaRanking[] | null>(null);

  useEffect(() => {
    // Sin sesión (o si Supabase falla) la landing sigue funcionando como visitante.
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        setSesion(!!data.session);
        if (!data.session) return;
        // La función SECURITY DEFINER solo devuelve el top 10 del propio salón, con nombre abreviado.
        const { data: filas, error } = await supabase.rpc("ranking_mi_salon");
        if (!error && Array.isArray(filas)) setRanking(filas as FilaRanking[]);
      })
      .catch(() => setSesion(false));
  }, []);

  const destino = sesion ? "/dashboard" : "/login";
  const onAcierto = () => setAciertos((n) => n + 1);

  return (
    <div className="landing bg-[#FAF7F2] text-[#181214]">
      <Navbar sesion={sesion} destino={destino} />
      <main>
        <Hero sesion={sesion} destino={destino} onAcierto={onAcierto} />
        <Grados onAcierto={onAcierto} />
        <Lab aciertos={aciertos} onAcierto={onAcierto} />
        <Aventura onAcierto={onAcierto} />
        <Ruta destino={destino} ranking={ranking} />
      </main>
      <Cierre />
    </div>
  );
}
