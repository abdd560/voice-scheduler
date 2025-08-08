import React, { useEffect, useState, useRef } from 'react'
import chrono from 'chrono-node'

export default function App() {
  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [events, setEvents] = useState([])
  const recognitionRef = useRef(null)

  useEffect(() => {
    const saved = localStorage.getItem('vs_events')
    if (saved) setEvents(JSON.parse(saved))
  }, [])

  useEffect(() => {
    localStorage.setItem('vs_events', JSON.stringify(events))
  }, [events])

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return
    const rec = new SpeechRecognition()
    rec.lang = 'en-US'
    rec.interimResults = false
    rec.onresult = (e) => {
      const t = Array.from(e.results).map(r => r[0].transcript).join('')
      setTranscript(t)
      handleTranscript(t)
      setListening(false)
    }
    rec.onend = () => setListening(false)
    recognitionRef.current = rec
  }, [])

  function startListening() {
    const rec = recognitionRef.current
    if (!rec) {
      alert('SpeechRecognition not supported in this browser. Try Chrome or Edge.')
      return
    }
    setTranscript('')
    setListening(true)
    rec.start()
  }

  function stopListening() {
    const rec = recognitionRef.current
    if (rec) rec.stop()
    setListening(false)
  }

  function handleTranscript(text) {
    if (!text || !text.trim()) return
    const parsed = chrono.parse(text, new Date(), { forwardDate: true })
    let when = null
    if (parsed && parsed.length > 0) {
      when = parsed[0].start.date()
    }

    const id = Date.now().toString()
    const event = {
      id,
      raw: text,
      title: prettifyTitle(text, when),
      when: when ? when.toISOString() : null
    }
    setEvents(prev => [event, ...prev])
  }

  function prettifyTitle(text, date) {
    if (!date) return text
    const fmt = new Intl.DateTimeFormat(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    })
    return `${text.trim()} — ${fmt.format(date)}`
  }

  function removeEvent(id) {
    setEvents(prev => prev.filter(e => e.id !== id))
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white to-slate-50 p-6 font-sans">
      <div className="max-w-3xl mx-auto">
        <header className="mb-6">
          <h1 className="text-3xl font-bold">VoiceScheduler</h1>
          <p className="text-slate-600 mt-1">Say something like: "Lunch with Sam at 12:30 tomorrow"</p>
        </header>

        <div className="flex items-center gap-4 mb-6">
          <div>
            <button
              onClick={() => (listening ? stopListening() : startListening())}
              className={`px-4 py-2 rounded-2xl shadow-md border ${listening ? 'bg-red-500 text-white' : 'bg-white'} transition`}
            >
              {listening ? 'Listening — click to stop' : '🎤 Speak'}
            </button>
          </div>
          <div className="flex-1">
            <div className="bg-white p-3 rounded-xl shadow-sm min-h-[56px] flex items-center">
              {transcript || <span className="text-slate-400">Your spoken text will appear here...</span>}
            </div>
          </div>
        </div>

        <section>
          <h2 className="text-xl font-semibold mb-3">Upcoming</h2>
          <div className="space-y-3">
            {events.length === 0 && <div className="text-slate-500">No events yet — try speaking one.</div>}
            {events.map(ev => (
              <div key={ev.id} className="bg-white p-3 rounded-2xl shadow-sm flex justify-between items-start">
                <div>
                  <div className="font-medium">{ev.title}</div>
                  <div className="text-sm text-slate-500">{ev.raw}</div>
                </div>
                <div className="text-right">
                  <button onClick={() => removeEvent(ev.id)} className="text-sm text-red-500">Remove</button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <footer className="mt-8 text-sm text-slate-500">
          Built with the Web Speech API + chrono-node. Events persist in your browser.
        </footer>
      </div>
    </div>
  )
}
