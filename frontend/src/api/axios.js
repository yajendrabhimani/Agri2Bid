import axios from 'axios'

const api = axios.create({
    baseURL: "http://localhost:3000",
})

// api.interceptors.request.use(
//     (config) => {
//         console.log("request interceptor is running...")

//     }
// )


api.interceptors.response.use(
    (response) => {
        console.log("response came:........")
        return response
    }
)

export default api