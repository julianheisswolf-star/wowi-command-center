import { euro } from '@/domain/format';
import type { Ziele } from '@/domain/typen';
import { useStore } from '@/store';
import { Abschnitt, Karte, T, Zahlfeld } from '@/ui/basis';
import { Seite } from '@/ui/seite';

export default function ZieleSeite() {
  const z = useStore((s) => s.einstellungen.ziele), setze = useStore((s) => s.setze), feld = (k: keyof Ziele, titel: string, einheit?: string) => <Zahlfeld key={k} titel={titel} einheit={einheit} wert={z[k]} min={1} onWert={(n) => { if (n !== null) setze({ ziele: { ...useStore.getState().einstellungen.ziele, [k]: n } }); }} />;
  const hoch = z.monat * 12;
  return (
    <Seite titel="Vertriebsziele">
      <Abschnitt titel="Umsatz"><Karte style={{ gap: 14 }}>{feld('monat', 'Monatsziel', '€')}{feld('quartal', 'Quartalsziel', '€')}{feld('jahr', 'Jahresziel', '€')}
        {hoch !== z.jahr && <T g="klein" ton="leise">Zwölf Monatsziele ergeben {euro(hoch)}, dein Jahresziel ist {euro(z.jahr)}. Beides zählt unabhängig voneinander.</T>}</Karte></Abschnitt>
      <Abschnitt titel="Pro Arbeitstag"><Karte style={{ gap: 14 }}>{feld('tagUnternehmen', 'Unternehmen kontaktieren')}{feld('tagEntscheider', 'Entscheider erreichen')}{feld('tagTermine', 'Termine vereinbaren')}</Karte></Abschnitt>
    </Seite>
  );
}
