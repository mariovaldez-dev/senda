import Link from 'next/link';
import { SendaLogo } from '@/presentation/components/atoms/SendaLogo';

export const metadata = {
  title: 'Aviso de Privacidad — Senda',
};

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-[430px] bg-[var(--bg-canvas)] px-6 py-12 text-[var(--ink-primary)]">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            ← Volver a Senda
          </Link>
          <SendaLogo size={22} />
        </div>

        <header className="space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--aura-accent)]">
            PRIVACIDAD Y SEGURIDAD
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            Aviso de Privacidad
          </h1>
          <p className="text-xs text-[var(--ink-secondary)]">
            Última actualización: Diciembre 2026
          </p>
        </header>

        <section className="space-y-4 rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-sm leading-relaxed text-[var(--ink-secondary)]">
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
              1. Datos que recopilamos
            </h2>
            <p>
              Para operar tu espacio privado de pareja guardamos únicamente la
              información que proporcionas: nombre o apodo, correo de Google,
              fecha de cumpleaños opcional, fecha de aniversario, notas,
              respuestas a preguntas diarias, fotos de recuerdos, fechas
              especiales, canciones dedicadas y deseos sellados.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
              2. Aislamiento privado por pareja
            </h2>
            <p>
              Cada espacio funciona bajo aislamiento estricto multi-tenant con
              políticas de seguridad a nivel de fila (RLS). Solo las dos cuentas
              vinculadas mediante su código único pueden consultar o editar sus
              recuerdos y notas. Las ideas de regalo marcadas en{' '}
              <em>Modo Sorpresa</em> solo son visibles para quien las creó.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
              3. Almacenamiento de fotografías
            </h2>
            <p>
              Tus fotografías se almacenan en un bucket privado cifrado y solo
              son accesibles mediante URLs firmadas para los miembros activos de
              tu espacio.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
              4. Eliminación permanente de cuenta
            </h2>
            <p>
              Puedes eliminar tu cuenta de forma permanente en cualquier momento
              desde la pestaña <strong>Espacio → Eliminar mi cuenta</strong>. Al
              confirmar, se revoca tu acceso y se eliminan tus datos personales y
              membresía de forma irreversible.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
