import { useState, useEffect } from 'react';

function StudentForm({ onSubmit, initialData, onCancel }) {
  const [formData, setFormData] = useState({
    student_name: '',
    student_id: '',
    student_class: '',
    student_marks: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const newErrors = {};
    if (!formData.student_name.trim()) newErrors.student_name = 'Student name is required';
    if (!formData.student_id.trim()) newErrors.student_id = 'Student ID is required';
    if (!formData.student_class.trim()) newErrors.student_class = 'Class is required';
    if (formData.student_marks === '' || formData.student_marks === null) {
      newErrors.student_marks = 'Marks are required';
    } else if (isNaN(formData.student_marks) || +formData.student_marks < 0 || +formData.student_marks > 100) {
      newErrors.student_marks = 'Enter a valid mark (0-100)';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  useEffect(() => {
    if (initialData) {
      setFormData({
        student_name: initialData.student_name || '',
        student_id: initialData.student_id || '',
        student_class: initialData.student_class || '',
        student_marks: initialData.student_marks?.toString() || '',
      });
      setErrors({});
    } else {
      setFormData({
        student_name: '',
        student_id: '',
        student_class: '',
        student_marks: '',
      });
    }
  }, [initialData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear the error for this field as user types
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    const success = await onSubmit({
      ...formData,
      student_marks: parseFloat(formData.student_marks),
    });

    if (success) {
      setFormData({ student_name: '', student_id: '', student_class: '', student_marks: '' });
      setErrors({});
    }
    setSubmitting(false);
  };

  const handleReset = () => {
    setFormData({ student_name: '', student_id: '', student_class: '', student_marks: '' });
    setErrors({});
  };

  return (
    <div className="animate-in">
      <div className="section-header">
        <h2>{initialData ? '✏️ Edit Student' : '📝 Student Registration'}</h2>
        <p>
          {initialData
            ? 'Update the student information below and save your changes.'
            : 'Fill in all the fields below to register a new student into the system.'}
        </p>
      </div>

      <div className="card form-container">
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            {/* Student Name */}
            <div className="form-group">
              <label className="form-label" htmlFor="student_name">
                👤 Full Name <span className="required">*</span>
              </label>
              <input
                id="student_name"
                name="student_name"
                type="text"
                className={`form-input ${errors.student_name ? 'error' : ''}`}
                placeholder="e.g. John Doe"
                value={formData.student_name}
                onChange={handleChange}
              />
              {errors.student_name && <span className="form-error">⚠ {errors.student_name}</span>}
            </div>

            {/* Student ID */}
            <div className="form-group">
              <label className="form-label" htmlFor="student_id">
                🆔 Student ID <span className="required">*</span>
              </label>
              <input
                id="student_id"
                name="student_id"
                type="text"
                className={`form-input ${errors.student_id ? 'error' : ''}`}
                placeholder="e.g. STU-2024-001"
                value={formData.student_id}
                onChange={handleChange}
              />
              {errors.student_id && <span className="form-error">⚠ {errors.student_id}</span>}
            </div>

            {/* Student Class */}
            <div className="form-group">
              <label className="form-label" htmlFor="student_class">
                🏫 Class <span className="required">*</span>
              </label>
              <input
                id="student_class"
                name="student_class"
                type="text"
                className={`form-input ${errors.student_class ? 'error' : ''}`}
                placeholder="e.g. Form 3A"
                value={formData.student_class}
                onChange={handleChange}
              />
              {errors.student_class && <span className="form-error">⚠ {errors.student_class}</span>}
            </div>

            {/* Student Marks */}
            <div className="form-group">
              <label className="form-label" htmlFor="student_marks">
                📊 Marks (0-100) <span className="required">*</span>
              </label>
              <input
                id="student_marks"
                name="student_marks"
                type="number"
                min="0"
                max="100"
                step="0.01"
                className={`form-input ${errors.student_marks ? 'error' : ''}`}
                placeholder="e.g. 85.5"
                value={formData.student_marks}
                onChange={handleChange}
              />
              {errors.student_marks && <span className="form-error">⚠ {errors.student_marks}</span>}
            </div>
          </div>

          {/* Actions */}
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              🔄 Reset
            </button>
            {initialData && (
              <button type="button" className="btn btn-secondary" onClick={onCancel}>
                ✕ Cancel
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner"></span> {initialData ? 'Updating...' : 'Registering...'}
                </>
              ) : (
                initialData ? '✅ Update Student' : '✅ Register Student'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default StudentForm;
