import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Dashboard from './Pages/Dashboard'
import { ToastContainer } from 'react-toastify'
const App = () => {
  return (
   <>
    <ToastContainer 
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
   <div>
    <Router>
      <Routes>
        <Route path='/*' element={<Dashboard />} />
      </Routes>
    </Router>
   </div>
   </>
  )
}

export default App