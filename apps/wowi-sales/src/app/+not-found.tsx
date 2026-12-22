import { Redirect } from 'expo-router';

/** Unbekannte Adressen führen zur Startseite, statt in einer Sackgasse zu enden. */
export default function NichtGefunden() { return <Redirect href="/" />; }
