import { Link } from 'react-router-dom'
import ImageCard from '../components/ImageCard.jsx'
import StateMessage from '../components/StateMessage.jsx'
import { useImages } from '../hooks/useImages.js'
import { formatFileSize } from '../utils/formatFileSize.js'
import '../styles/Dashboard.css'

const RECENT_IMAGES_LIMIT = 4

export default function Dashboard() {
  const { images, loading, error, refetch } = useImages()

  const totalSize = images.reduce(
    (sum, img) => sum + (typeof img.size === 'number' ? img.size : 0),
    0,
  )

  const formats = Array.from(
    new Set(
      images
        .map((img) => img.format?.trim().toUpperCase())
        .filter(Boolean),
    ),
  )

  const recentImages = images.slice(0, RECENT_IMAGES_LIMIT)

  return (
    <section className="dashboard">
      <header className="dashboard__header">
        <h1>Panel de imágenes</h1>
        <Link className="dashboard__action" to="/upload">
          Subir imágenes
        </Link>
      </header>

      {loading && (
        <StateMessage
          variant="loading"
          title="Cargando resumen..."
          description="Consultando las métricas de tus imágenes."
        />
      )}

      {!loading && error && (
        <StateMessage
          variant="error"
          title="No se pudo cargar el panel"
          description={error}
          actionLabel="Reintentar"
          onAction={refetch}
        />
      )}

      {!loading && !error && images.length === 0 && (
        <StateMessage
          variant="empty"
          title="Aún no hay imágenes"
          description="Sube tus primeras imágenes para ver aquí el resumen y las subidas recientes."
          actionLabel="Subir imágenes"
          actionTo="/upload"
        />
      )}

      {!loading && !error && images.length > 0 && (
        <>
          <div className="dashboard__stats" aria-label="Resumen general">
            <article className="dashboard__stat-card">
              <span className="dashboard__stat-label">Total de imágenes</span>
              <span className="dashboard__stat-value">{images.length}</span>
            </article>

            <article className="dashboard__stat-card">
              <span className="dashboard__stat-label">Peso total</span>
              <span className="dashboard__stat-value">
                {formatFileSize(totalSize)}
              </span>
            </article>

            <article className="dashboard__stat-card">
              <span className="dashboard__stat-label">Formatos presentes</span>
              {formats.length > 0 ? (
                <div className="dashboard__formats">
                  {formats.map((format) => (
                    <span key={format} className="dashboard__format-pill">
                      {format}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="dashboard__stat-value">—</span>
              )}
            </article>
          </div>

          <section className="dashboard__recent" aria-label="Últimas imágenes subidas">
            <div className="dashboard__section-header">
              <h2 className="dashboard__section-title">
                Últimas imágenes subidas
              </h2>
              <Link className="dashboard__link" to="/gallery">
                Ver galería completa
              </Link>
            </div>

            <div className="dashboard__grid">
              {recentImages.map((image) => (
                <ImageCard key={image.id ?? image.public_id} image={image} />
              ))}
            </div>
          </section>
        </>
      )}
    </section>
  )
}
