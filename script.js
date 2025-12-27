/*
 * Blutdruck‑Tracker Script
 *
 * Dieses Skript verwaltet das Erfassen, Speichern, Importieren und Exportieren
 * von Blutdruckmessungen im Browser. Die Messdaten werden in der
 * localStorage gehalten, so dass sie beim erneuten Laden des Browsers
 * bestehen bleiben. Die Daten können als JSON exportiert und wieder
 * importiert werden. Außerdem zeichnet dieses Skript ein einfaches
 * Liniendiagramm auf einem HTML‑Canvas, um die systolischen,
 * diastolischen und optional die Puls‑Werte über die Zeit darzustellen.
 */

document.addEventListener('DOMContentLoaded', function () {
  // Versuchen vorhandene Daten aus dem localStorage zu laden
  let bpData = [];
  let saved;
  try {
    saved = localStorage.getItem('bpData');
    if (saved) {
      bpData = JSON.parse(saved);
    }
  } catch (error) {
    console.warn('Konnte gespeicherte Daten nicht lesen:', error);
    bpData = [];
  }

  // Standardmessungen für den ersten Start (wenn keine Daten vorhanden sind).
  const defaultData = [
    { date: '2025-12-20 09:00', systolic: 130, diastolic: 84, pulse: 60 },
    { date: '2025-12-20 15:00', systolic: 124, diastolic: 74, pulse: 63 },
    { date: '2025-12-20 23:30', systolic: 132, diastolic: 75, pulse: 61 },
    { date: '2025-12-21 10:30', systolic: 112, diastolic: 65, pulse: 77 },
    { date: '2025-12-21 13:00', systolic: 123, diastolic: 71, pulse: 66 },
    { date: '2025-12-21 19:15', systolic: 137, diastolic: 83, pulse: 61 },
    { date: '2025-12-22 08:40', systolic: 130, diastolic: 94, pulse: 59 },
    { date: '2025-12-23 08:30', systolic: 133, diastolic: 86, pulse: 56 },
    { date: '2025-12-23 15:30', systolic: 135, diastolic: 83, pulse: 56 },
    { date: '2025-12-23 22:25', systolic: 139, diastolic: 86, pulse: 52 },
    { date: '2025-12-24 12:30', systolic: 139, diastolic: 86, pulse: 59 },
    { date: '2025-12-24 20:25', systolic: 146, diastolic: 90, pulse: 62 },
    { date: '2025-12-25 09:30', systolic: 140, diastolic: 89, pulse: 54 },
    { date: '2025-12-25 22:25', systolic: 134, diastolic: 105, pulse: 68 },
    { date: '2025-12-26 15:15', systolic: 130, diastolic: 78, pulse: 73 },
    { date: '2025-12-27 10:30', systolic: 131, diastolic: 82, pulse: 76 }
  ];

  // Wenn keine Messungen vorhanden sind (z.B. beim ersten Seitenaufruf), Standardwerte laden
  if (!saved || !Array.isArray(bpData) || bpData.length === 0) {
    bpData = [...defaultData];
    try {
      localStorage.setItem('bpData', JSON.stringify(bpData));
    } catch (err) {
      console.warn('Konnte Standarddaten nicht im localStorage speichern:', err);
    }
  }

  const form = document.getElementById('measurement-form');
  const tableBody = document.getElementById('tableBody');
  const exportButton = document.getElementById('exportButton');
  const importButton = document.getElementById('importButton');
  const importFileInput = document.getElementById('importFileInput');
  // Kein Chart.js notwendig, wir zeichnen das Diagramm selbst auf dem Canvas

  /**
   * Speichert die aktuellen Messdaten im localStorage.
   */
  function saveData() {
    localStorage.setItem('bpData', JSON.stringify(bpData));
  }

  /**
   * Rendert die Tabelle mit allen gespeicherten Messungen.
   */
  function renderTable() {
    tableBody.innerHTML = '';
    // Nach Datum sortieren (älteste zuerst)
    const sorted = [...bpData].sort((a, b) => new Date(a.date) - new Date(b.date));
    for (const entry of sorted) {
      const tr = document.createElement('tr');
      // Datum als lokale Zeichenkette anzeigen
      const dateCell = document.createElement('td');
      dateCell.textContent = new Date(entry.date).toLocaleString();
      tr.appendChild(dateCell);
      // Systolisch
      const sysCell = document.createElement('td');
      sysCell.textContent = entry.systolic;
      tr.appendChild(sysCell);
      // Diastolisch
      const diaCell = document.createElement('td');
      diaCell.textContent = entry.diastolic;
      tr.appendChild(diaCell);
      // Puls
      const pulseCell = document.createElement('td');
      pulseCell.textContent = entry.pulse !== undefined && entry.pulse !== null ? entry.pulse : '';
      tr.appendChild(pulseCell);
      // Aktions‑Zelle mit Bearbeiten- und Löschen‑Schaltflächen
      const actionCell = document.createElement('td');
      // Bearbeiten-Button
      const editButton = document.createElement('button');
      editButton.textContent = 'Bearbeiten';
      editButton.className = 'btn btn-secondary btn-sm me-1';
      editButton.addEventListener('click', function () {
        editEntry(entry);
      });
      // Löschen-Button
      const deleteButton = document.createElement('button');
      deleteButton.textContent = 'Löschen';
      deleteButton.className = 'btn btn-danger btn-sm';
      deleteButton.addEventListener('click', function () {
        deleteEntry(entry);
      });
      actionCell.appendChild(editButton);
      actionCell.appendChild(deleteButton);
      tr.appendChild(actionCell);
      tableBody.appendChild(tr);
    }
  }

  /**
   * Zeichnet das Liniendiagramm anhand der gespeicherten Daten neu.
   */
  /**
   * Zeichnet ein einfaches Liniendiagramm in den Canvas mit den Daten.
   * Wir verwenden keine externe Bibliothek, sondern zeichnen die Linien
   * direkt.
   */
  function renderChart() {
    const canvas = document.getElementById('bpChart');
    const ctx = canvas.getContext('2d');
    // Größe des Canvas an die tatsächliche Breite des Containers anpassen
    const width = canvas.parentElement.clientWidth;
    const height = canvas.parentElement.clientHeight;
    canvas.width = width;
    canvas.height = height;
    ctx.clearRect(0, 0, width, height);

    const padding = 40;
    const plotW = width - padding * 2;
    const plotH = height - padding * 2;

    if (!bpData || bpData.length === 0) {
      // Wenn keine Daten vorhanden sind, zeigen wir nur die Achsen an
      ctx.strokeStyle = '#888';
      ctx.beginPath();
      ctx.moveTo(padding, padding);
      ctx.lineTo(padding, padding + plotH);
      ctx.lineTo(padding + plotW, padding + plotH);
      ctx.stroke();
      return;
    }

    // Daten sortieren nach Datum
    const sorted = [...bpData].sort((a, b) => new Date(a.date) - new Date(b.date));
    // Zeitbereich berechnen
    // Für die Zeitachse das Datumsfeld ggf. von "YYYY-MM-DD HH:MM" nach ISO konvertieren
    const times = sorted.map(item => {
      const raw = item.date;
      const iso = typeof raw === 'string' ? raw.replace(' ', 'T') : raw;
      return new Date(iso).getTime();
    });
    let minTime = Math.min(...times);
    let maxTime = Math.max(...times);
    if (minTime === maxTime) {
      // Wenn nur ein Punkt vorhanden ist, fügen wir eine Sekunde hinzu, um eine Breite zu schaffen
      maxTime += 1000;
    }
    // Wertebereich berechnen (systolisch, diastolisch, Puls falls vorhanden)
    const values = [];
    sorted.forEach(item => {
      values.push(item.systolic);
      values.push(item.diastolic);
      if (item.pulse !== null && item.pulse !== undefined) values.push(item.pulse);
    });
    let minVal = Math.min(...values);
    let maxVal = Math.max(...values);
    // Kleiner Puffer oben/unten hinzufügen
    const margin = (maxVal - minVal) * 0.1;
    if (margin > 0) {
      minVal -= margin;
      maxVal += margin;
    }
    if (minVal === maxVal) {
      maxVal += 1;
    }

    // Hilfsfunktionen zum Skalieren
    const scaleX = (t) => padding + ((t - minTime) / (maxTime - minTime)) * plotW;
    const scaleY = (v) => padding + plotH - ((v - minVal) / (maxVal - minVal)) * plotH;

    // Achsen zeichnen
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, padding + plotH);
    ctx.lineTo(padding + plotW, padding + plotH);
    ctx.stroke();

    // Gitternetz‑Linien und y‑Achsen‑Beschriftungen (5 Ticks)
    ctx.fillStyle = '#555';
    ctx.font = '12px sans-serif';
    const yTicks = 5;
    for (let i = 0; i <= yTicks; i++) {
      const value = minVal + (i / yTicks) * (maxVal - minVal);
      const y = scaleY(value);
      ctx.strokeStyle = 'rgba(0,0,0,0.1)';
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(padding + plotW, y);
      ctx.stroke();
      ctx.fillStyle = '#555';
      ctx.fillText(Math.round(value).toString(), 5, y + 4);
    }
    // x‑Achsen‑Beschriftungen (bis zu 4 Labels)
    const xLabelsCount = Math.min(sorted.length, 4);
    for (let i = 0; i < xLabelsCount; i++) {
      const index = Math.round((i / (xLabelsCount - 1)) * (sorted.length - 1));
      const entry = sorted[index];
      const iso = typeof entry.date === 'string' ? entry.date.replace(' ', 'T') : entry.date;
      const x = scaleX(new Date(iso).getTime());
      const label = new Date(iso).toLocaleDateString();
      ctx.fillStyle = '#555';
      ctx.save();
      ctx.translate(x, padding + plotH + 15);
      ctx.rotate(-Math.PI / 4);
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }

    // Funktion zum Zeichnen einer Linie
    function drawLine(dataArray, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      dataArray.forEach((item, idx) => {
        // Datum ggf. in ISO‑Format bringen (Leerzeichen in 'T' umwandeln)
        const iso = typeof item.date === 'string' ? item.date.replace(' ', 'T') : item.date;
        const x = scaleX(new Date(iso).getTime());
        const y = scaleY(item.value);
        if (idx === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.stroke();
    }

    // Linien für systolische Werte zeichnen
    const systolicArray = sorted.map(item => ({ date: item.date, value: item.systolic }));
    drawLine(systolicArray, '#dc3545');
    // Linien für diastolische Werte zeichnen
    const diastolicArray = sorted.map(item => ({ date: item.date, value: item.diastolic }));
    drawLine(diastolicArray, '#0d6efd');
    // Linien für Puls zeichnen, falls vorhanden
    const pulseArray = sorted.filter(item => item.pulse !== null && item.pulse !== undefined).map(item => ({ date: item.date, value: item.pulse }));
    if (pulseArray.length > 0) {
      drawLine(pulseArray, '#ffc107');
    }

    // Legende zeichnen
    const legendX = padding + plotW - 120;
    let legendY = padding;
    ctx.font = '12px sans-serif';
    function drawLegendItem(text, color) {
      ctx.fillStyle = color;
      ctx.fillRect(legendX, legendY, 12, 12);
      ctx.fillStyle = '#555';
      ctx.fillText(text, legendX + 18, legendY + 10);
      legendY += 18;
    }
    drawLegendItem('Systolisch', '#dc3545');
    drawLegendItem('Diastolisch', '#0d6efd');
    if (pulseArray.length > 0) {
      drawLegendItem('Puls', '#ffc107');
    }
  }

  /**
   * Aktualisiert Tabelle, Diagramm und speichert Daten.
   */
  function updateUI() {
    renderTable();
    renderChart();
    saveData();
  }

  /**
   * Entfernt einen Datensatz aus der Liste und aktualisiert die Anzeige.
   * @param {Object} entry Das zu löschende Messobjekt
   */
  function deleteEntry(entry) {
    const index = bpData.indexOf(entry);
    if (index > -1) {
      bpData.splice(index, 1);
      updateUI();
    }
  }

  /**
   * Lädt einen Datensatz zum Bearbeiten in das Formular und entfernt ihn aus der Liste.
   * @param {Object} entry Das zu bearbeitende Messobjekt
   */
  function editEntry(entry) {
    const index = bpData.indexOf(entry);
    if (index > -1) {
      bpData.splice(index, 1);
      // Formular mit den Werten füllen
      document.getElementById('dateInput').value = entry.date;
      document.getElementById('systolicInput').value = entry.systolic;
      document.getElementById('diastolicInput').value = entry.diastolic;
      document.getElementById('pulseInput').value = entry.pulse !== undefined && entry.pulse !== null ? entry.pulse : '';
      updateUI();
    }
  }

  // Formularverarbeitung: Messung hinzufügen
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const date = document.getElementById('dateInput').value;
    const systolic = parseInt(document.getElementById('systolicInput').value, 10);
    const diastolic = parseInt(document.getElementById('diastolicInput').value, 10);
    const pulseValue = document.getElementById('pulseInput').value;
    const pulse = pulseValue === '' ? null : parseInt(pulseValue, 10);
    if (!date || isNaN(systolic) || isNaN(diastolic)) {
      alert('Bitte geben Sie gültige Messdaten ein.');
      return;
    }
    bpData.push({ date, systolic, diastolic, pulse });
    form.reset();
    // Eingabefeld für Datum/Zeit wieder mit dem aktuellen Zeitpunkt vorausfüllen
    const now2 = new Date();
    const formattedNow2 = `${now2.getFullYear()}-${pad(now2.getMonth() + 1)}-${pad(now2.getDate())} ${pad(now2.getHours())}:${pad(now2.getMinutes())}`;
    document.getElementById('dateInput').value = formattedNow2;
    updateUI();
  });

  // Exportieren der Messdaten als JSON-Datei
  exportButton.addEventListener('click', function () {
    const dataStr = JSON.stringify(bpData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'blood_pressure_data.json';
    // Damit der Klick funktioniert, wird der Link temporär ins DOM eingefügt
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  // Importieren von Messdaten aus einer JSON-Datei
  importButton.addEventListener('click', function () {
    const file = importFileInput.files[0];
    if (!file) {
      alert('Bitte wählen Sie eine JSON-Datei aus.');
      return;
    }
    const reader = new FileReader();
    reader.onload = function (event) {
      try {
        const importedData = JSON.parse(event.target.result);
        if (Array.isArray(importedData)) {
          // Validierung der importierten Datensätze
          const validData = importedData.filter(item => {
            return (
              item.date && !isNaN(new Date(item.date)) &&
              typeof item.systolic === 'number' &&
              typeof item.diastolic === 'number'
            );
          });
          bpData = validData;
          updateUI();
          alert('Daten wurden importiert.');
        } else {
          alert('Ungültiges Datenformat.');
        }
      } catch (error) {
        alert('Fehler beim Einlesen der Datei.');
      }
    };
    reader.readAsText(file);
  });

  // Initiale Anzeige
  updateUI();

  // Aktuelles Datum und Uhrzeit in das Eingabefeld eintragen
  const dateInput = document.getElementById('dateInput');
  function pad(n) {
    return n.toString().padStart(2, '0');
  }
  const now = new Date();
  const formattedNow = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  dateInput.value = formattedNow;
});