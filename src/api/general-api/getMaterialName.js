import { httpServer } from '@/api/httpClient'

export const getMaterialName = searchInput => {
	return httpServer.post(
		'/ControlList/getmaterialname2articlelike',
		{
			article: searchInput,
		},
		{
			headers: {
				Authorization: 'Bearer ' + localStorage.jwt,
			},
		}
	)
}
