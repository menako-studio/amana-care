'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Plus, Minus, MapPin, Clock, Phone, CheckCircle, Mail } from 'lucide-react'
import ScrollReveal from '@/components/ui/ScrollReveal'
import styles from './page.module.css'
import {
  trackFormSubmit,
  trackFAQOpen,
  trackWhatsAppOpen,
  trackContact,
  trackSelectContent,
  trackOutboundClick,
} from '@/lib/analytics'

const InstagramIcon = ({ size = 20, className = '', color = 'currentColor' }: { size?: number; className?: string; color?: string }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke={color}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
)

const faqs = [
  {
    q: 'Selama seharian di daycare, kegiatannya apa saja?',
    a: `Di pagi hari–setelah mandi pagi dan sarapan–ada kelas aktivitas anak, dengan kegiatan standar preschool/PAUD yang dipandu oleh Teacher. Dilanjutkan dengan makan siang, tidur siang, free play, mandi, dan makan sore, sebelum diakhiri dengan persiapan penjemputan.\n\nAda juga kegiatan ekstrakurikuler Happy Ngaji, yakni kelas mengaji dan pengenalan nilai-nilai Islami (huruf hijaiyah, fiqih, adab) untuk anak usia dini melalui metode yang menyenangkan dan ramah anak.`,
  },
  {
    q: 'Berapa rasio antara pengasuh dan anak?',
    a: `Untuk kelompok usia 6-12 bulan, rasionya adalah 1:2. Satu orang caregiver akan mendampingi maksimal 2 anak, terdiri dari 1 anak usia 6-12 bulan dan 1 anak yang lebih besar.\n\nUntuk kelompok usia 1-6 tahun, rasio pengasuh dan anak adalah 1:3, di mana 1 caregiver akan mendampingi maksimal 3 anak.`,
  },
  {
    q: 'Apakah ada akses CCTV untuk orang tua?',
    a: 'Pasti! Akses CCTV untuk orang tua tersedia melalui mobile app yang bisa diakses 24/7.',
  },
  {
    q: 'Makan yang disediakan di daycare seperti apa?',
    a: 'Kami menyediakan masakan rumahan yang dimasak di dapur milik Amana Care, dengan menu sehat yang disusun dengan kebutuhan nutrisi anak.',
  },
  {
    q: 'Apakah bisa survei langsung ke lokasi?',
    a: 'Bisa! Survei bisa dilakukan setiap hari Senin-Jumat, pukul 09:00-17:00, atau Sabtu, pukul 09:00-12:00, dengan perjanjian melalui WhatsApp.',
  },
  {
    q: 'Apakah ada biaya trial sebelum mendaftar?',
    a: 'Kami memiliki program free trial daycare untuk 1x kehadiran sehingga Amana Parents tidak perlu membayarkan biaya apapun sebelum mendaftar.',
  },
]

const ageGroups = ['6–12 bulan', '1–2 tahun', '2–3 tahun', '3–4 tahun', '4–6 tahun']

export default function Kontak() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [form, setForm] = useState({ nama: '', namaAnak: '', usia: '', wa: '', pesan: '' })
  const [visitForm, setVisitForm] = useState({ nama: '', namaAnak: '', usia: '', tanggal: '', waktu: 'Pagi (09:00 – 11:00 WIB)', wa: '', pesan: '' })
  const [submitted, setSubmitted] = useState(false)
  const [submittedVisit, setSubmittedVisit] = useState(false)
  const [method, setMethod] = useState<'form' | 'visit'>('form')

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleVisitChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setVisitForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleMethodChange = (newMethod: 'form' | 'visit') => {
    setMethod(newMethod)
    trackSelectContent(
      'contact_method_tab',
      newMethod,
      newMethod === 'form' ? 'Form Pendaftaran' : 'Jadwalkan Site Visit'
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const msg = encodeURIComponent(
      `Halo Amana Care! 👋\n\nSaya ingin bertanya mengenai pendaftaran/layanan:\n\n` +
      `👤 Nama Orang Tua: ${form.nama}\n` +
      `👶 Nama Anak: ${form.namaAnak}\n` +
      `🎂 Usia Anak: ${form.usia}\n` +
      `${form.pesan ? `💬 Pertanyaan: ${form.pesan}\n` : ''}` +
      `\nMohon dibantu ya! Terima kasih 🙏`
    )
    window.open(`https://wa.me/6281513075155?text=${msg}`, '_blank')
    trackFormSubmit('kontak_page_form', form.usia)
    trackWhatsAppOpen('kontak_form_submit')
    setSubmitted(true)
  }

  const handleVisitSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const msg = encodeURIComponent(
      `Halo Amana Care! 👋\n\n` +
      `Saya ingin mengajukan jadwal Site Visit / Kunjungan ke Amana Care Bintaro:\n\n` +
      `👤 Nama Orang Tua: ${visitForm.nama}\n` +
      `👶 Nama Anak: ${visitForm.namaAnak}\n` +
      `🎂 Usia Anak: ${visitForm.usia}\n` +
      `📅 Rencana Tanggal Kunjungan: ${visitForm.tanggal}\n` +
      `⏰ Waktu Sesi: ${visitForm.waktu}\n` +
      `📱 Nomor WA: ${visitForm.wa}\n` +
      `${visitForm.pesan ? `💬 Catatan: ${visitForm.pesan}\n` : ''}` +
      `\nMohon konfirmasi ketersediaan jadwalnya ya! Terima kasih 🙏`
    )
    window.open(`https://wa.me/6281513075155?text=${msg}`, '_blank')
    trackFormSubmit('kontak_site_visit_form', visitForm.usia)
    trackWhatsAppOpen('kontak_site_visit_submit')
    setSubmittedVisit(true)
  }

  return (
    <div className={styles.wrapper}>
      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.heroBg}>
          <Image
            src="/images/hero-sleep-area.jpg"
            alt="Kontak Amana Care Bintaro"
            fill
            priority
            sizes="100vw"
            className={styles.heroImg}
          />
          <div className={styles.heroOverlay} />
        </div>
        <div className={`container ${styles.heroContent}`}>
          <ScrollReveal direction="up">
            <span className={styles.heroBadge}>📞 Kontak Kami</span>
            <h1 className="heading-1" style={{ color: 'var(--color-white)' }}>
              Hubungi Amana Care
            </h1>
            <p className={styles.heroSubtitle}>
              Kami selalu senang mendengar dari Anda. Hubungi kami untuk kunjungan,
              informasi biaya daycare, atau pertanyaan lainnya.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* Main Grid */}
      <section className="section" style={{ background: 'var(--color-white)' }}>
        <div className="container">
          <div className={styles.grid}>
            {/* Left: Info */}
            <ScrollReveal direction="left">
              <div className={styles.infoSide}>
                <div className={styles.infoCard}>
                  <h2 className={styles.infoTitle}>Informasi Kontak &amp; Lokasi</h2>
                  <div className={styles.infoList}>
                    <div className={styles.infoItem}>
                      <div className={`icon-container ${styles.infoIcon}`} style={{ background: 'rgba(0, 180, 216, 0.12)' }}>
                        <MapPin size={20} color="var(--color-primary-dark)" />
                      </div>
                      <div>
                        <p className={styles.infoLabel}>Alamat</p>
                        <p className={styles.infoValue}>
                          <a
                            href="https://maps.app.goo.gl/wDcVkLnHHKspT3239"
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.infoLink}
                            onClick={() => trackOutboundClick('https://maps.app.goo.gl/wDcVkLnHHKspT3239', 'Kontak Page Address Map')}
                          >
                            Ruko Kebayoran Square Blok D-01,<br />
                            Bintaro Jaya Sektor 7, Pondok Aren,<br />
                            Kota Tangerang Selatan, Banten
                          </a>
                        </p>
                      </div>
                    </div>

                    <div className={styles.infoItem}>
                      <div className={`icon-container ${styles.infoIcon}`} style={{ background: 'rgba(255, 209, 102, 0.15)' }}>
                        <Clock size={20} color="#B8820A" />
                      </div>
                      <div>
                        <p className={styles.infoLabel}>Jam Operasional</p>
                        <p className={styles.infoLink}>Senin–Jumat: 07.00–19.00 WIB</p>
                      </div>
                    </div>

                    <div className={styles.infoItem}>
                      <div className={`icon-container ${styles.infoIcon}`} style={{ background: 'rgba(37, 211, 102, 0.12)' }}>
                        <Phone size={20} color="#128C7E" />
                      </div>
                      <div>
                        <p className={styles.infoLabel}>WhatsApp</p>
                        <a
                          href="https://wa.me/6281513075155"
                          className={styles.infoLink}
                          onClick={() => trackWhatsAppOpen('contact_page_phone_link')}
                        >
                          +62 815-1307-5155
                        </a>
                      </div>
                    </div>

                    <div className={styles.infoItem}>
                      <div className={`icon-container ${styles.infoIcon}`} style={{ background: 'rgba(57, 194, 231, 0.12)' }}>
                        <Mail size={20} color="var(--color-primary-dark)" />
                      </div>
                      <div>
                        <p className={styles.infoLabel}>Email</p>
                        <a
                          href="mailto:amanacare.id@gmail.com"
                          className={styles.infoLink}
                          onClick={() => trackContact('email', 'amanacare.id@gmail.com', 'Contact Page Email Link')}
                        >
                          amanacare.id@gmail.com
                        </a>
                      </div>
                    </div>

                    <div className={styles.infoItem}>
                      <div className={`icon-container ${styles.infoIcon}`} style={{ background: 'rgba(239, 140, 140, 0.12)' }}>
                        <InstagramIcon size={20} color="#E1306C" />
                      </div>
                      <div>
                        <p className={styles.infoLabel}>Instagram</p>
                        <a
                          href="https://www.instagram.com/haloamana"
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.infoLink}
                          onClick={() => trackOutboundClick('https://www.instagram.com/haloamana', 'Kontak Page Instagram Link')}
                        >
                          @haloamana
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                <div className={styles.mapWrapper}>
                  <iframe
                    title="Google Maps Lokasi Amana Care Bintaro"
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3965.927103569966!2d106.7126997!3d-6.2733159!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e69fb958fc8c2ab%3A0xd5c7fbfd12746252!2sAmana%20Care!5e0!3m2!1sen!2sid!4v1700000000000!5m2!1sen!2sid"
                    width="100%"
                    height="320"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              </div>
            </ScrollReveal>

            {/* Right: Form */}
            <ScrollReveal direction="right" delay={100}>
              <div className={styles.formSide}>
                <div className={styles.methodSelector}>
                  <button
                    type="button"
                    className={`${styles.methodBtn} ${method === 'form' ? styles.methodBtnActive : ''}`}
                    onClick={() => handleMethodChange('form')}
                  >
                    📝 Form Pendaftaran
                  </button>
                  <button
                    type="button"
                    className={`${styles.methodBtn} ${method === 'visit' ? styles.methodBtnActive : ''}`}
                    onClick={() => handleMethodChange('visit')}
                  >
                    📅 Jadwalkan Site Visit
                  </button>
                </div>

                {method === 'visit' ? (
                  !submittedVisit ? (
                    <form className={styles.form} onSubmit={handleVisitSubmit} noValidate>
                      <h2 className={styles.formTitle}>Form Jadwalkan Site Visit</h2>
                      <p className={styles.formDesc}>Pilih tanggal &amp; waktu kunjungan Anda untuk dikonfirmasi via WhatsApp.</p>

                      <div className={styles.field}>
                        <label htmlFor="visit-nama" className={styles.label}>Nama Lengkap Orang Tua *</label>
                        <input
                          type="text"
                          id="visit-nama"
                          name="nama"
                          className={styles.input}
                          placeholder="Nama Bapak/Ibu"
                          value={visitForm.nama}
                          onChange={handleVisitChange}
                          required
                        />
                      </div>

                      <div className={styles.row}>
                        <div className={styles.field}>
                          <label htmlFor="visit-namaAnak" className={styles.label}>Nama Si Kecil *</label>
                          <input
                            type="text"
                            id="visit-namaAnak"
                            name="namaAnak"
                            className={styles.input}
                            placeholder="Nama panggilan anak"
                            value={visitForm.namaAnak}
                            onChange={handleVisitChange}
                            required
                          />
                        </div>
                        <div className={styles.field}>
                          <label htmlFor="visit-usia" className={styles.label}>Kelompok Usia *</label>
                          <select
                            id="visit-usia"
                            name="usia"
                            className={styles.input}
                            value={visitForm.usia}
                            onChange={handleVisitChange}
                            required
                          >
                            <option value="">Pilih kelompok usia</option>
                            {ageGroups.map((age) => (
                              <option key={age} value={age}>{age}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className={styles.row}>
                        <div className={styles.field}>
                          <label htmlFor="visit-tanggal" className={styles.label}>Rencana Tanggal *</label>
                          <input
                            type="date"
                            id="visit-tanggal"
                            name="tanggal"
                            className={styles.input}
                            value={visitForm.tanggal}
                            onChange={handleVisitChange}
                            required
                          />
                        </div>
                        <div className={styles.field}>
                          <label htmlFor="visit-waktu" className={styles.label}>Pilihan Sesi Waktu *</label>
                          <select
                            id="visit-waktu"
                            name="waktu"
                            className={styles.input}
                            value={visitForm.waktu}
                            onChange={handleVisitChange}
                            required
                          >
                            <option value="Pagi (09:00 – 11:00 WIB)">Sesi Pagi (09.00 – 11.00 WIB)</option>
                            <option value="Siang (13:00 – 15:00 WIB)">Sesi Siang (13.00 – 15.00 WIB)</option>
                            <option value="Fleksibel / Sesuai Kesepakatan">Fleksibel / Sesuai Kesepakatan</option>
                          </select>
                        </div>
                      </div>

                      <div className={styles.field}>
                        <label htmlFor="visit-wa" className={styles.label}>Nomor WhatsApp Aktif *</label>
                        <input
                          type="tel"
                          id="visit-wa"
                          name="wa"
                          className={styles.input}
                          placeholder="08xxxxxxxxxx"
                          value={visitForm.wa}
                          onChange={handleVisitChange}
                          required
                        />
                      </div>

                      <div className={styles.field}>
                        <label htmlFor="visit-pesan" className={styles.label}>Catatan atau Pertanyaan (Opsional)</label>
                        <textarea
                          id="visit-pesan"
                          name="pesan"
                          className={`${styles.input} ${styles.textarea}`}
                          placeholder="Tuliskan catatan khusus terkait rencana kunjungan..."
                          rows={3}
                          value={visitForm.pesan}
                          onChange={handleVisitChange}
                        />
                      </div>

                      <button type="submit" className="btn btn-primary btn-lg" id="kontak-page-visit-submit">
                        Jadwalkan Kunjungan via WhatsApp 📅
                      </button>
                    </form>
                  ) : (
                    <div className={styles.success}>
                      <CheckCircle size={48} color="var(--color-green)" />
                      <h2 className={styles.successTitle}>Pengajuan Kunjungan Terkirim!</h2>
                      <p className={styles.successText}>
                        WhatsApp web/aplikasi sedang dibuka. Tim kami akan segera mengonfirmasi jadwal kunjungan Anda. Terima kasih!
                      </p>
                      <button className="btn btn-outline" onClick={() => setSubmittedVisit(false)}>
                        Jadwalkan Lagi
                      </button>
                    </div>
                  )
                ) : !submitted ? (
                  <form className={styles.form} onSubmit={handleSubmit} noValidate>
                    <h2 className={styles.formTitle}>Form Pendaftaran / Tanya Info</h2>
                    <p className={styles.formDesc}>Hubungi kami langsung via tombol kirim untuk membuka chat WhatsApp.</p>

                    <div className={styles.field}>
                      <label htmlFor="nama" className={styles.label}>Nama Lengkap Orang Tua *</label>
                      <input
                        type="text"
                        id="nama"
                        name="nama"
                        className={styles.input}
                        placeholder="Nama Bapak/Ibu"
                        value={form.nama}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div className={styles.row}>
                      <div className={styles.field}>
                        <label htmlFor="namaAnak" className={styles.label}>Nama Si Kecil *</label>
                        <input
                          type="text"
                          id="namaAnak"
                          name="namaAnak"
                          className={styles.input}
                          placeholder="Nama panggilan anak"
                          value={form.namaAnak}
                          onChange={handleChange}
                          required
                        />
                      </div>
                      <div className={styles.field}>
                        <label htmlFor="usia" className={styles.label}>Kelompok Usia *</label>
                        <select
                          id="usia"
                          name="usia"
                          className={styles.input}
                          value={form.usia}
                          onChange={handleChange}
                          required
                        >
                          <option value="">Pilih kelompok usia</option>
                          {ageGroups.map((age) => (
                            <option key={age} value={age}>{age}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className={styles.field}>
                      <label htmlFor="wa" className={styles.label}>Nomor WhatsApp Aktif *</label>
                      <input
                        type="tel"
                        id="wa"
                        name="wa"
                        className={styles.input}
                        placeholder="08xxxxxxxxxx"
                        value={form.wa}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div className={styles.field}>
                      <label htmlFor="pesan" className={styles.label}>Pesan atau Pertanyaan</label>
                      <textarea
                        id="pesan"
                        name="pesan"
                        className={`${styles.input} ${styles.textarea}`}
                        placeholder="Tuliskan pertanyaan Anda di sini..."
                        rows={4}
                        value={form.pesan}
                        onChange={handleChange}
                      />
                    </div>

                    <button type="submit" className="btn btn-primary btn-lg" id="kontak-page-form-submit">
                      Kirim via WhatsApp 💬
                    </button>
                  </form>
                ) : (
                  <div className={styles.success}>
                    <CheckCircle size={48} color="var(--color-green)" />
                    <h2 className={styles.successTitle}>Pesan Anda Telah Terkirim!</h2>
                    <p className={styles.successText}>
                      WhatsApp web/aplikasi sedang dibuka. Tim kami akan segera menanggapi pertanyaan Anda. Terima kasih!
                    </p>
                    <button className="btn btn-outline" onClick={() => setSubmitted(false)}>
                      Kirim Pesan Lain
                    </button>
                  </div>
                )}
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="section">
        <div className="container">
          <ScrollReveal direction="up">
            <div className={styles.faqHeader}>
              <span className="section-label">❔ Tanya Jawab</span>
              <h2 className="heading-2">Pertanyaan Sering Diajukan</h2>
              <p className={styles.faqSubtitle}>
                Berikut jawaban atas beberapa pertanyaan umum dari para calon orang tua Amana Care.
              </p>
            </div>
          </ScrollReveal>

          <div className={styles.faqList}>
            {faqs.map((faq, idx) => (
              <ScrollReveal key={idx} direction="up" delay={idx * 60}>
                <div className={`${styles.faqItem} ${openFaq === idx ? styles.faqOpen : ''}`}>
                  <button
                    type="button"
                    className={styles.faqQuestion}
                    id={`faq-q-${idx}`}
                    aria-expanded={openFaq === idx}
                    aria-controls={`faq-a-${idx}`}
                    onClick={() => {
                      const next = openFaq === idx ? null : idx
                      setOpenFaq(next)
                      if (next !== null) trackFAQOpen(faq.q, idx)
                    }}
                  >
                    <span>{faq.q}</span>
                    {openFaq === idx ? (
                      <Minus size={18} aria-hidden="true" />
                    ) : (
                      <Plus size={18} aria-hidden="true" />
                    )}
                  </button>
                  <div
                    className={styles.faqAnswer}
                    id={`faq-a-${idx}`}
                    role="region"
                    aria-labelledby={`faq-q-${idx}`}
                  >
                    <div className={styles.faqAnswerInner}>
                      <p>{faq.a}</p>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
