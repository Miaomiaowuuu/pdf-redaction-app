import React, { useState, useRef, useEffect } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import { extractEntities } from '../utils/entityExtraction'
import { getDateColor, getNameColor } from '../utils/colors'
import './CentrePanel.css'

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).href

function CentrePanel({ pdf, setPdf, currentPage, setCurrentPage, setEntities, selectedEntities }) {
  const canvasRef = useRef(null)
  const overlayRef = useRef(null)
  const containerRef = useRef(null)
  const [pageScale] = useState(1.5)
  const [loading, setLoading] = useState(false)

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    setLoading(true)
    try {
      console.log('Start loading PDF:', file.name)
      const arrayBuffer = await file.arrayBuffer()
      const pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
      console.log('PDF loaded successfully, total %d pages', pdfDoc.numPages)
      
      setPdf(pdfDoc)
      setCurrentPage(1)

      // Extract all text and entities
      const extracted = await extractTextAndEntities(pdfDoc)
      console.log('Extracted entities:', extracted)
      setEntities(extracted)
    } catch (error) {
      console.error('Failed to load PDF:', error)
      alert('Failed to load PDF: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  // Extract all text from a PDF and identify entities.
  const extractTextAndEntities = async (pdfDoc) => {
    const entityMap = { dates: [], names: [] }
    let dateIndex = 0
    let nameIndex = 0

    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      try {
        const page = await pdfDoc.getPage(pageNum)
        const textContent = await page.getTextContent()
        
        // Merge all text items
        const pageText = textContent.items
          .map(item => (typeof item.str !== 'undefined' ? item.str : ''))
          .join(' ')

        console.log(`Page ${pageNum} text:`, pageText.substring(0, 100))

        // Extract entities
        const { dates, names } = extractEntities(pageText)

        // Add page number information
        dates.forEach(date => {
          entityMap.dates.push({
            id: `date-${dateIndex++}`,
            text: date,
            type: 'date',
            pageNum: pageNum
          })
        })

        names.forEach(name => {
          entityMap.names.push({
            id: `name-${nameIndex++}`,
            text: name,
            type: 'name',
            pageNum: pageNum
          })
        })
      } catch (error) {
        console.error(`Failed to extract text from page ${pageNum}:`, error)
      }
    }

    // Remove duplicates
    entityMap.dates = Array.from(
      new Map(entityMap.dates.map(item => [item.text, item])).values()
    )
    entityMap.names = Array.from(
      new Map(entityMap.names.map(item => [item.text, item])).values()
    )
    console.log(`✓ Total: ${entityMap.dates.length} dates, ${entityMap.names.length} names`)
    return entityMap
  }

  // Render PDF page
  useEffect(() => {
    if (!pdf || !canvasRef.current) return

    const renderPage = async () => {
      try {
        console.log('Rendering page %d...', currentPage)
        const page = await pdf.getPage(currentPage)
        
        // Get page viewport
        const viewport = page.getViewport({ scale: pageScale })

        const canvas = canvasRef.current
        if (!canvas) return

        // Set the actual pixel size of the canvas.
        canvas.width = viewport.width
        canvas.height = viewport.height

        // Set CSS size
        canvas.style.width = viewport.width + 'px'
        canvas.style.height = viewport.height + 'px'

        const ctx = canvas.getContext('2d')
        
        // Clear the background and fill it with white.
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        
        // Render PDF
        const renderTask = page.render({
          canvasContext: ctx,
          viewport: viewport
        })
        
        await renderTask.promise

        console.log(`✓ Page ${currentPage} rendered successfully (${viewport.width}x${viewport.height})`)
      } catch (error) {
        console.error('✗ Failed to render page:', error)
      }
    }

    renderPage()
  }, [pdf, currentPage, pageScale])

  // Handle highlight when selected entities change
  useEffect(() => {
    const overlay = overlayRef.current
    if (!overlay || !pdf) return

    const normalize = (value) => value
      .toLowerCase()
      .replace(/[.,;:!?()[\]{}"“”‘’]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    const buildTextItems = (items) => {
      const entries = []
      let cursor = 0

      for (const item of items) {
        if (!item.str) continue
        const text = normalize(item.str)
        if (!text) continue

        if (entries.length > 0) {
          cursor += 1 // one separator space between items
        }

        const startIndex = cursor
        const endIndex = cursor + text.length
        entries.push({ item, text, startIndex, endIndex })
        cursor = endIndex
      }

      const pageText = entries.map(entry => entry.text).join(' ')
      return { entries, pageText }
    }

    const findMatchesForEntity = (pageText, itemEntries, entityText) => {
      const normalizedEntity = normalize(entityText)
      if (!normalizedEntity) return []

      const matches = []
      let searchIndex = 0

      while (searchIndex < pageText.length) {
        const matchStart = pageText.indexOf(normalizedEntity, searchIndex)
        if (matchStart === -1) break

        const matchEnd = matchStart + normalizedEntity.length
        const startEntryIndex = itemEntries.findIndex(entry => entry.endIndex > matchStart)
        const endEntryIndex = itemEntries.slice().reverse().findIndex(entry => entry.startIndex < matchEnd)

        if (startEntryIndex !== -1 && endEntryIndex !== -1) {
          const realEnd = itemEntries.length - 1 - endEntryIndex
          if (realEnd >= startEntryIndex) {
            matches.push({ start: startEntryIndex, end: realEnd })
          }
        }

        searchIndex = matchStart + 1
      }

      return matches
    }

    const drawHighlights = async () => {
      try {
        const page = await pdf.getPage(currentPage)
        const textContent = await page.getTextContent()
        const viewport = page.getViewport({ scale: pageScale })
        overlay.innerHTML = ''

        const { entries: itemEntries, pageText } = buildTextItems(textContent.items)
        const entityPages = selectedEntities.filter(entity => entity.pageNum === currentPage)
        let totalHighlights = 0
        
        for (const entity of entityPages) {
          const matches = findMatchesForEntity(pageText, itemEntries, entity.text)
          if (matches.length === 0) {
            console.warn(`No highlight match found for "${entity.text}" on page ${currentPage}`)
          }

          const isDate = entity.type === 'date'
          const bgColor = isDate ? getDateColor() : getNameColor()
          const borderColor = isDate ? '#FFC107' : '#2196F3'

          for (const { start, end } of matches) {
            for (let j = start; j <= end; j++) {
              const itemData = itemEntries[j].item
              const [,,, , x, y] = itemData.transform
              const fontHeight = Math.abs(itemData.transform[3])
              const width = itemData.width
              const paddingY = Math.max(fontHeight * 0.05, 1)
              const rect = viewport.convertToViewportRectangle([
                x,
                y - paddingY,
                x + width,
                y + fontHeight + paddingY
              ])
              const vx1 = rect[0]
              const vy1 = rect[1]
              const vx2 = rect[2]
              const vy2 = rect[3]
              const canvas = canvasRef.current

              if (!canvas) continue
              const scaleX =
                canvas.clientWidth / canvas.width

              const scaleY =
                canvas.clientHeight / canvas.height
              

              const left =
                Math.min(vx1, vx2) * scaleX

              const top =
                Math.min(vy1, vy2) * scaleY

              const highlightWidth =
                Math.abs(vx2 - vx1) * scaleX

              const highlightHeight =
                Math.abs(vy2 - vy1) * scaleY

              const highlightDiv =
                document.createElement('div')

              highlightDiv.className = 'highlight-box'
              highlightDiv.style.position = 'absolute'
              highlightDiv.style.left =`${left}px`
              highlightDiv.style.top = `${top}px`
              highlightDiv.style.width = `${highlightWidth}px`
              highlightDiv.style.height = `${highlightHeight}px`
              highlightDiv.style.backgroundColor = bgColor
              highlightDiv.style.boxSizing = 'border-box'
              highlightDiv.style.opacity = '0.85'
              highlightDiv.style.borderRadius = '2px'
              highlightDiv.style.pointerEvents = 'none'
              highlightDiv.style.zIndex = '10'

              overlay.appendChild(highlightDiv)
           }

            totalHighlights++
          }
      }
        console.log(`Drawing ${totalHighlights} highlight(s) for ${entityPages.length} selected item(s) on page ${currentPage}`)
      } catch (error) {
        console.error('Error drawing highlights:', error)
      }
    }

    drawHighlights()
  }, [selectedEntities, currentPage, pdf, pageScale])

  return (
    <div className="centre-panel">
      {!pdf ? (
        <div className="upload-area">
          <label className="upload-label">
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileUpload}
              disabled={loading}
              style={{ display: 'none' }}
            />
            <div className="upload-box">
              <div className="upload-icon">📤</div>
              <div className="upload-text">
                {loading ? 'Loading...' : 'Click to upload PDF'}
              </div>
              <div className="upload-hint">or drag & drop your PDF here</div>
            </div>
          </label>
        </div>
      ) : (
        <>
          <div className="pdf-toolbar">
            <span className="toolbar-info">
              Page {currentPage} of {pdf.numPages}
            </span>
            <label htmlFor="re-upload" className="re-upload-btn">
              📁 Upload New PDF
            </label>
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
              id="re-upload"
            />
          </div>
          {/* Debug info for highlighting */}
          {selectedEntities.length > 0 && (
            <div className="debug-info">
              <span>
                🎯 {selectedEntities.length} selected item{selectedEntities.length > 1 ? 's' : ''}, {selectedEntities.filter(e => e.pageNum === currentPage).length} on current page
              </span>
            </div>
          )}
          <div className="pdf-viewer" ref={containerRef}>
            <div className="canvas-wrapper">
              <canvas 
                ref={canvasRef} 
                className="pdf-canvas"
              />
              <div 
                ref={overlayRef}
                className="highlight-overlay"
             />
          </div>
         </div>
        </>
      )}
    </div>
  )
}

export default CentrePanel
