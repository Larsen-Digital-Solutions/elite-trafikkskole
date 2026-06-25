# Elite Trafikkskole – nettside (rebrand)

High-end statisk nettside for **Elite Trafikkskole AS** (Haugesund & Karmøy), bygget ved å rebrande Thor Trafikk-malen til Elites merkevare og innhold.

## Forhåndsvisning
Lokal server kjører på **http://localhost:5500** (`node scripts/serve-elite.mjs` fra repo-roten).

## Designgrunnlag
- **Mal:** Thor Trafikk (`Larsen-Digital-Solutions/thortrafikk`) – samme komponenter, kvalitet og selvhostede fonter (Space Grotesk + Plus Jakarta Sans).
- **Farger:** rebrandet fra grønn til **Elites koksgrå + rød** (fra logoen). `--accent: #D81F2A`, mørke seksjoner/footer i koksgrå `#14171C`.
- Ingen falske anmeldelser/garantier (Elite har ikke det) – erstattet med medlemskap/trygghet.

## Sider
| Fil | Innhold |
|---|---|
| `index.html` | Hjem |
| `klasse-b.html` | Klasse B (manuell/automat, trinn 1–4, FAQ) |
| `klasse-mc.html` | Klasse A og A1 – MC |
| `klasse-be.html` | Klasse BE/B96 – tilhenger |
| `priser.html` | Priser (Elites faktiske priser) + priskalkulator |
| `booking.html` | **Egen bookingkalender + kommende kurs (ekte TABS-data)** |
| `om-oss.html` | Om oss + de 7 trafikklærerne |
| `kontakt.html` | Kontakt (skjema, kart, info) |
| `vilkar.html` | Vilkår (foreløpige) |

## TABS-integrasjon (booking / kommende kurs)
Vi fant datakilden i deres Network-fane:
- Bookingsystem: **TABS**, `officeId = 1583`, API-host `api.tabs.no` (self-hostet proxy på elitetrafikkskole.no).
- Kursdata: `GET /api/v2/courses?format=json&officeId=1583` (krever `Referer`-header) → returnerer klasser, kursdatoer, ledige plasser, pris. **Vi koblet oss på og hentet ekte data.**
- Lagret i `data/kurs.json`; `js/booking.js` rendrer en egen kalender + kursliste fra dette, og forsøker live-oppdatering ved sidelast (faller tilbake til bakt data hvis CORS blokkerer fra annet domene).
- **Påmelding/registrering** går trygt videre til TABS: `https://minside.tabs.no/r/Objw`.
- Live kjøretime-booking (slots) ligger bak TABS-innlogging og bør fortsatt skje der – vår booking-side er en proff front som leverer over til TABS.

**Når siden hostes på elitetrafikkskole.no:** endre `COURSES_URL` i `js/booking.js` til relativ sti (`/api/v2/courses?...`) for at live-oppdatering skal virke uten CORS.

## Korrekt Elite-info (verifisert mot deres side)
Org.nr 927 941 252 · tlf 90 50 80 60 · elitetrafikkskole@gmail.com · besøk Øvregata 186, 5525 Haugesund · post Tuhauggata 21 · kurslokale Solvang, Skjoldavegen 117, 5519 Haugesund · medlem Trafikkforum + NTSF · Instagram @elitetrafikkskole · Facebook EliteTrafikkskole.

## Må gjøres før lansering
- **Foto:** Elite har ingen egne bilder på nett (kun logo). Nåværende bilder er nøytrale kjørefoto (arvet fra malen) – **bytt til Elites egne**.
- **Kontaktskjema:** bruker demo-handler (viser takk-melding). Koble til ekte endepunkt (f.eks. Web3Forms) – markert med TODO i `kontakt.html`.
- **Vilkår:** foreløpige – gjennomgå før publisering. Betalingsmetoder bør bekreftes.
- **Priser:** veiledende, hentet fra deres side – bekreft mot offisiell liste. Statens gebyrer kommer i tillegg.
- **Favicon/OG-bilde:** bytt til Elite-spesifikke.

## Kilde
Research + datauttrekk via curl mot elitetrafikkskole.no / TABS-API (Playwright var ikke forhåndsinstallert; curl ga oss likevel den ekte feeden). 2026-06-24.
