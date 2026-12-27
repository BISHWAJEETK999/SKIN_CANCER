Place your trained Keras model here as:

    skin_cancer_model.h5

The Python service loads it once at startup from this exact path
(python-ai/models/skin_cancer_model.h5).

Optionally also place model_metadata.json here (see
model_metadata.example.json) to declare the exact class-label order,
input size, and preprocessing scheme from your training notebook.
