package mth.services;

import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import mth.models.Task;
import mth.repository.TaskRepository;

@Service
public class TaskService {

	@Autowired
	TaskRepository TR;

	public Object addTask(Task T) {
		Map<String, Object> response = new HashMap<>();
		try {
			if (T.getStatus() == 0) {
				T.setStatus(1);
			}

			TR.save(T);

			response.put("code", 200);
			response.put("message", "Task has been added.");
			response.put("task", T);
		} catch (Exception e) {
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}

	public Object listTask() {
		Map<String, Object> response = new HashMap<>();
		try {
			response.put("code", 200);
			response.put("tasks", TR.findAll());
		} catch (Exception e) {
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}
}
