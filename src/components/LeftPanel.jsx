import React, { useState, useEffect } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import './LeftPanel.css'

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).href

function LeftPanel({ pdf, currentPage, onPageSelect }) {
  const [thumbnails, setThumbnails] = useState([])

  useEffect(() => {
    if (!pdf) {
      setThumbnails([])
      return
    }

const generateThumbnails = async () => {
  const thumbs = []

  for (let i = 1; i <= pdf.numPages; i++) {
    try {
      const page = await pdf.getPage(i)
      
      // Get the page's default viewport without scaling
      const baseViewport = page.getViewport({ scale: 1 })
      
      // Calculate scale to fit thumbnail to panel width (about 120px)
      const scale = 120 / baseViewport.width
      const viewport = page.getViewport({ scale: scale })
      
      // Create canvas
      const canvas = document.createElement('canvas')
      canvas.width = viewport.width
      canvas.height = viewport.height
      
      const ctx = canvas.getContext('2d')
      
      // Key: Clear canvas and fill white background
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      
      // Render PDF to canvas
      await page.render({
        canvasContext: ctx,
        viewport: viewport
      }).promise
      
      // Convert to image
      const dataUrl = canvas.toDataURL('image/png')
      
      thumbs.push({
        pageNum: i,
        dataUrl: dataUrl
      })
      
      console.log(`✓ Thumbnail for page ${i} generated successfully`)
    } catch (error) {
      console.error(`✗ Failed to generate thumbnail for page ${i}:`, error)
    }
  }

  setThumbnails(thumbs)
}

    generateThumbnails()
  }, [pdf])

  return (
    <div className="left-panel">
      <div className="left-panel-header">📄 Pages</div>
      <div className="thumbnails-container">
        {thumbnails.map(thumb => (
          <div
            key={thumb.pageNum}
            className={`thumbnail ${currentPage === thumb.pageNum ? 'active' : ''}`}
            onClick={() => onPageSelect(thumb.pageNum)}
            title={`Go to page ${thumb.pageNum}`}
          >
            <img src={thumb.dataUrl} alt={`Page ${thumb.pageNum}`} />
            <span className="page-number">{thumb.pageNum}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default LeftPanel