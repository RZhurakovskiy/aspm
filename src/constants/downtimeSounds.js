// Звуки простоя. name хранится в справочнике простоев (andon_downtime.downtime.melody) и
// приходит в station.melodu на лейаутах - менять имена нельзя, только добавлять.
export const DOWNTIME_SOUNDS = [
	{ name: "Аудио 1", src: require("../../public/sound-project/sound1.mp3") },
	{ name: "Аудио 2", src: require("../../public/sound-project/sound2.mp3") },
	{ name: "Аудио 3", src: require("../../public/sound-project/sound3.mp3") },
	{ name: "Аудио 4", src: require("../../public/sound-project/sound4.mp3") },
	{ name: "Аудио 5", src: require("../../public/sound-project/sound5.mp3") },
]
