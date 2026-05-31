import React from 'react'
import './RightPanel.css'

function RightPanel({
  entities,
  selectedEntities,
  onSelectEntity,
  onPageJump,
  showDates,
  setShowDates,
  showNames,
  setShowNames
}) {
  const handleEntityClick = (entity) => {
    onSelectEntity(entity)
    onPageJump(entity.pageNum)
  }

  const isEntitySelected = (entity) => {
    return selectedEntities.some(item => item.id === entity.id)
  }

  return (
    <div className="right-panel">
      <div className="right-panel-title">🔍 Entities</div>

      {/* Dates */}
      <div className="entity-section">
        <div
          className="entity-section-header"
          onClick={() => setShowDates(!showDates)}
        >
          <span className="toggle-icon">{showDates ? '▼' : '▶'}</span>
          <span className="section-label">Show Dates</span>
          <span className="badge">{entities.dates.length}</span>
        </div>
        {showDates && (
          <div className="entity-list">
            {entities.dates.length === 0 ? (
              <div className="empty-state">No dates found</div>
            ) : (
              entities.dates.map(date => (
                <div
                  key={date.id}
                  className={`entity-item ${
                    isEntitySelected(date) ? 'active' : ''
                  }`}
                  onClick={() => handleEntityClick(date)}
                >
                  <span className="entity-text">{date.text}</span>
                  <span className="page-badge">p.{date.pageNum}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Names */}
      <div className="entity-section">
        <div
          className="entity-section-header"
          onClick={() => setShowNames(!showNames)}
        >
          <span className="toggle-icon">{showNames ? '▼' : '▶'}</span>
          <span className="section-label">Show Names</span>
          <span className="badge">{entities.names.length}</span>
        </div>
        {showNames && (
          <div className="entity-list">
            {entities.names.length === 0 ? (
              <div className="empty-state">No names found</div>
            ) : (
              entities.names.map(name => (
                <div
                  key={name.id}
                  className={`entity-item ${
                    isEntitySelected(name) ? 'active' : ''
                  }`}
                  onClick={() => handleEntityClick(name)}
                >
                  <span className="entity-text">{name.text}</span>
                  <span className="page-badge">p.{name.pageNum}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default RightPanel