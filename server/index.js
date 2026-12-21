const { connectFirebase } = require('./src/config/firebase')
const { createApp } = require('./src/app')

const firebase = connectFirebase()
const app = createApp(firebase)
const port = Number(process.env.PORT || 3000)
app.listen(port, () => console.log('Ticket API listening on port', port, 'for', firebase.projectId))
