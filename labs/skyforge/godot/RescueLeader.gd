extends Node

signal assigned(message: String)

func assign_reports(board: Array, agents: Array) -> void:
	if agents[0].fault:return
	for t in board:
		if t.owner>=0:continue
		for i in range(1,30):
			if not agents[i].fault and agents[i].ticket==-1 and i%3==t.skill:
				t.owner=i
				t.status="ASSIGNED"
				agents[i].ticket=t.number-1
				assigned.emit("D01 assigned #%02d to %s / %s role available"%[t.number,agents[i].id,agents[i].role])
				break

