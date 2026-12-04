"use client";

import Link from "next/link";
import Header from "@/components/Header";
import ConfiguracionClaret from "@/components/ConfiguracionClaret";
import MiSalonConfiguracion from "@/app/perfil/MiSalonConfiguracion";
import { Etiqueta, Icono, MascotaClaret } from "@/components/ui";

export default function ConfiguracionPage() {
  return (
    <div className="min-h-screen pb-24 text-duo-ink lg:pb-0 dark:text-[#F4EEF0]">
      <Header />

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <section className="relative overflow-hidden rounded-3xl border-2 border-[#4C0C1C] shadow-[0_5px_0_#4C0C1C] bg-[#3A0611] p-5 text-white sm:p-7 lg:p-8">
          <div
            aria-hidden="true"
            className="halo-lento pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#B42B43]/35 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(to_right,rgba(255,255,255,.55)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,.55)_1px,transparent_1px)] [background-size:52px_52px]"
          />
          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div className="min-w-0">
              <div className="flex flex-wrap gap-2">
                <Etiqueta color="bg-[#D9A075] text-[#2A130A]">Configuración</Etiqueta>
                <Etiqueta color="bg-white/12 text-white">Se guarda en este dispositivo</Etiqueta>
              </div>
              <h1 className="titulo-editorial mt-3 text-2xl sm:text-3xl lg:text-4xl">
                Tu experiencia EduClaret
              </h1>
              <p className="mt-2 max-w-2xl text-xs font-normal leading-relaxed text-white/80 sm:text-sm">
                Ajusta la apariencia, el sonido, los mensajes y los ejercicios a tu gusto. Todo se
                conserva en este dispositivo.
              </p>
              <Link
                href="/perfil"
                className="mt-4 inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold transition hover:bg-white/20"
              >
                <Icono nombre="flecha" className="h-4 w-4 rotate-180" />
                Volver al perfil
              </Link>
            </div>
            <MascotaClaret className="h-20 w-20 shrink-0 sm:h-24 sm:w-24" />
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
          <MiSalonConfiguracion />
          <ConfiguracionClaret />
        </div>
      </main>
    </div>
  );
}
