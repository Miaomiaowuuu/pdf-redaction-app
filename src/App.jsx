import React, { useState } from 'react'
import './App.css'
import LeftPanel from './components/LeftPanel'
import CentrePanel from './components/CentrePanel'
import RightPanel from './components/RightPanel'

function App() {
  const [pdf, setPdf] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [entities, setEntities] = useState({ dates: [], names: [] })
  const [selectedEntities, setSelectedEntities] = useState([])
  const [showDates, setShowDates] = useState(true)
  const [showNames, setShowNames] = useState(true)

  const toggleSelectedEntity = (entity) => {
    setSelectedEntities(prev => {
      const exists = prev.some(item => item.id === entity.id)
      if (exists) {
        return prev.filter(item => item.id !== entity.id)
      }
      return [...prev, entity]
    })
  }

  return (
    <div className="app-container">
      <LeftPanel 
        pdf={pdf}
        currentPage={currentPage}
        onPageSelect={setCurrentPage}
      />
      <CentrePanel 
        pdf={pdf}
        setPdf={setPdf}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        setEntities={setEntities}
        selectedEntities={selectedEntities}
      />
      <RightPanel 
        entities={entities}
        selectedEntities={selectedEntities}
        onSelectEntity={toggleSelectedEntity}
        onPageJump={setCurrentPage}
        showDates={showDates}
        setShowDates={setShowDates}
        showNames={showNames}
        setShowNames={setShowNames}
      />
    </div>
  )
}

export default App