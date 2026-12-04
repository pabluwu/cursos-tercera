import { ExternalLink } from 'lucide-react'

export default function PdfViewer({ url, titulo }: { url: string; titulo: string }) {
  return (
    <div>
      <iframe
        src={url}
        title={`Presentación: ${titulo}`}
        className="h-[60vh] w-full rounded-card border border-line bg-raised sm:h-[70vh]"
      />
      <p className="mt-3">
        <a className="btn btn-sm" href={url} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="h-4 w-4" aria-hidden /> Abrir PDF
        </a>
        <span className="ml-3 text-sm text-mute">Si no se ve en tu celular, ábrelo en una pestaña aparte.</span>
      </p>
    </div>
  )
}
