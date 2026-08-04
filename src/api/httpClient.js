// src/api/httpClient.js
import baseLine from "@/general-functions/baseLine"
import baseLineMaitanence from "@/general-functions/baseLineMaitanence"
import { BASE_LOCATION } from "@/config/appEnv"
import axios from "axios"

const locationWeb = BASE_LOCATION

// Основной клиент
export const httpServer = axios.create({
	withCredentials: true,
	baseURL: baseLine,
	headers: { "Accept-Language": "ru-RU,ru", "Location-Web": locationWeb },
})

// Для blob
export const httpServerBlob = axios.create({
	responseType: "blob",
	withCredentials: true,
	baseURL: baseLine,
	headers: { "Accept-Language": "ru-RU,ru", "Location-Web": locationWeb },
})

// Для maitanence
export const httpServerMaitanence = axios.create({
	withCredentials: true,
	baseURL: baseLineMaitanence,
	headers: { "Accept-Language": "ru-RU,ru", "Location-Web": locationWeb },
})
